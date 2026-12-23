import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as QRCode from 'qrcode';
import { PgService } from '../database/pg.service';
import { AuthPayload } from './auth.guard';
import {
  CreateMemberDto,
  MembershipStatus,
  MembershipTier,
  UpdateMemberStatusDto,
} from './dto/registration.dto';

export interface MemberRecord {
  id: number;
  member_id: string;
  user_id: number | null;
  full_name: string;
  email: string;
  phone: string | null;
  organization: string | null;
  tier: MembershipTier;
  status: MembershipStatus;
  photo_url: string | null;
  approved_at: string | null;
  expiry_date: string | null;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class RegistrationService {
  constructor(private readonly pg: PgService) {}

  private toMemberView(row: MemberRecord) {
    return {
      id: row.id,
      memberId: row.member_id,
      userId: row.user_id,
      fullName: row.full_name,
      email: row.email,
      phone: row.phone,
      organization: row.organization,
      tier: row.tier,
      status: row.status,
      photoUrl: row.photo_url,
      approvedAt: row.approved_at,
      expiryDate: row.expiry_date,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private isStaff(user?: AuthPayload): boolean {
    return user?.role === 'ADMIN_APPROVER' || user?.role === 'FINANCE_OFFICER';
  }

  private canAccessMember(row: MemberRecord, user: AuthPayload): boolean {
    if (this.isStaff(user)) return true;
    return row.email.toLowerCase() === user.email.toLowerCase() || row.user_id === user.sub;
  }

  async generateMemberId(year = new Date().getFullYear()): Promise<string> {
    const result = await this.pg.query<{ next_num: string }>(
      `SELECT COALESCE(MAX(id), 0) + 1 AS next_num FROM members.members`,
    );
    const nextNum = parseInt(result.rows[0]?.next_num || '1', 10);
    return `CW-${year}-${String(nextNum).padStart(4, '0')}`;
  }

  async createMember(dto: CreateMemberDto, userId?: number) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.pg.query<MemberRecord>(
      'SELECT id FROM members.members WHERE email = $1',
      [normalizedEmail],
    );
    if (existing.rows.length > 0) {
      throw new ConflictException('A member application with this email already exists');
    }

    const memberId = await this.generateMemberId();
    const result = await this.pg.query<MemberRecord>(
      `INSERT INTO members.members (
        member_id, user_id, full_name, email, phone, organization, tier, status, photo_url
      )
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING', $8)
       RETURNING *`,
      [
        memberId,
        userId ?? null,
        dto.fullName.trim(),
        normalizedEmail,
        dto.phone?.trim() || null,
        dto.organization?.trim() || null,
        dto.tier,
        dto.photoUrl || null,
      ],
    );

    return this.toMemberView(result.rows[0]);
  }

  async listMembers(filters?: { status?: string; tier?: string; q?: string }) {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters?.status) {
      params.push(filters.status.toUpperCase());
      conditions.push(`status = $${params.length}`);
    }
    if (filters?.tier) {
      params.push(filters.tier.toUpperCase());
      conditions.push(`tier = $${params.length}`);
    }
    if (filters?.q && filters.q.trim()) {
      params.push(`%${filters.q.trim().toLowerCase()}%`);
      conditions.push(
        `(LOWER(full_name) LIKE $${params.length} OR LOWER(email) LIKE $${params.length} OR LOWER(member_id) LIKE $${params.length})`,
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await this.pg.query<MemberRecord>(
      `SELECT * FROM members.members ${whereClause} ORDER BY id DESC`,
      params,
    );
    return result.rows.map((r) => this.toMemberView(r));
  }

  private async findByIdentifier(idOrCode: string): Promise<MemberRecord> {
    const isNumeric = /^\d+$/.test(idOrCode);
    const result = isNumeric
      ? await this.pg.query<MemberRecord>('SELECT * FROM members.members WHERE id = $1', [
          parseInt(idOrCode, 10),
        ])
      : await this.pg.query<MemberRecord>(
          'SELECT * FROM members.members WHERE UPPER(member_id) = UPPER($1)',
          [idOrCode],
        );

    if (result.rows.length === 0) {
      throw new NotFoundException(`Member "${idOrCode}" not found`);
    }
    return result.rows[0];
  }

  async getMyMembership(user: AuthPayload) {
    const result = await this.pg.query<MemberRecord>(
      `SELECT * FROM members.members
       WHERE user_id = $1 OR LOWER(email) = LOWER($2)
       ORDER BY id DESC LIMIT 1`,
      [user.sub, user.email],
    );
    if (result.rows.length === 0) {
      throw new NotFoundException('No member profile found for this account');
    }
    return this.toMemberView(result.rows[0]);
  }

  async getMember(idOrCode: string, user: AuthPayload) {
    const row = await this.findByIdentifier(idOrCode);
    if (!this.canAccessMember(row, user)) {
      throw new ForbiddenException('You can only view your own membership profile');
    }
    return this.toMemberView(row);
  }

  async getQrCard(idOrCode: string, user: AuthPayload) {
    const row = await this.findByIdentifier(idOrCode);
    if (!this.canAccessMember(row, user)) {
      throw new ForbiddenException('You can only access your own digital ID card');
    }

    const qrPayload = {
      memberId: row.member_id,
      fullName: row.full_name,
      tier: row.tier,
      status: row.status,
      expiryDate: row.expiry_date,
      issuer: 'Code Warrior Association',
    };

    const qrCodeDataUrl = await QRCode.toDataURL(JSON.stringify(qrPayload), {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 260,
      color: {
        dark: '#0B1220',
        light: '#FFFFFF',
      },
    });

    return {
      member: this.toMemberView(row),
      qrPayload,
      qrCodeDataUrl,
      generatedAt: new Date().toISOString(),
    };
  }

  async updateStatus(idOrCode: string, dto: UpdateMemberStatusDto) {
    const existing = await this.findByIdentifier(idOrCode);
    const nextApprovedAt =
      dto.approvedAt !== undefined
        ? dto.approvedAt
        : dto.status === 'APPROVED' || dto.status === 'ACTIVE'
          ? existing.approved_at ?? new Date().toISOString()
          : existing.approved_at;
    const nextExpiry = dto.expiryDate !== undefined ? dto.expiryDate : existing.expiry_date;

    const updated = await this.pg.query<MemberRecord>(
      `UPDATE members.members
       SET status = $1, approved_at = $2, expiry_date = $3, updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [dto.status, nextApprovedAt, nextExpiry, existing.id],
    );

    return this.toMemberView(updated.rows[0]);
  }
}
