import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PgService } from '../database/pg.service';
import { LoginDto, RegisterDto, UpdateUserRoleDto } from './dto/auth.dto';

export interface UserRecord {
  id: number;
  full_name: string;
  email: string;
  password_hash?: string;
  role: 'MEMBER' | 'ADMIN_APPROVER' | 'FINANCE_OFFICER';
  is_active: boolean;
  last_login: string | null;
  created_at: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly pg: PgService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.pg.query<UserRecord>(
      'SELECT id FROM auth.users WHERE email = $1',
      [dto.email.toLowerCase()],
    );
    if (existing.rows.length > 0) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const result = await this.pg.query<UserRecord>(
      `INSERT INTO auth.users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, 'MEMBER')
       RETURNING id, full_name, email, role, is_active, created_at`,
      [dto.fullName.trim(), dto.email.toLowerCase(), passwordHash],
    );

    const user = result.rows[0];
    return {
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        role: user.role,
        isActive: user.is_active,
      },
    };
  }

  async login(dto: LoginDto) {
    const result = await this.pg.query<UserRecord>(
      `SELECT id, full_name, email, password_hash, role, is_active
       FROM auth.users WHERE email = $1`,
      [dto.email.toLowerCase()],
    );

    const user = result.rows[0];
    if (!user || !user.password_hash) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!user.is_active) {
      throw new UnauthorizedException('Account is locked. Contact an administrator.');
    }

    const valid = await bcrypt.compare(dto.password, user.password_hash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    await this.pg.query('UPDATE auth.users SET last_login = NOW() WHERE id = $1', [user.id]);

    const payload = { sub: user.id, email: user.email, role: user.role, fullName: user.full_name };
    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        role: user.role,
        isActive: user.is_active,
      },
    };
  }

  async listUsers() {
    const result = await this.pg.query<UserRecord>(
      `SELECT id, full_name, email, role, is_active, last_login, created_at
       FROM auth.users ORDER BY id ASC`,
    );
    return result.rows.map((u) => ({
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      role: u.role,
      isActive: u.is_active,
      lastLogin: u.last_login,
      createdAt: u.created_at,
    }));
  }

  async updateUserRole(userId: number, dto: UpdateUserRoleDto) {
    const existing = await this.pg.query<UserRecord>(
      'SELECT id, role, is_active FROM auth.users WHERE id = $1',
      [userId],
    );
    if (existing.rows.length === 0) {
      throw new NotFoundException(`User ${userId} not found`);
    }

    const nextRole = dto.role ?? existing.rows[0].role;
    const nextActive = dto.isActive ?? existing.rows[0].is_active;

    const updated = await this.pg.query<UserRecord>(
      `UPDATE auth.users
       SET role = $1, is_active = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING id, full_name, email, role, is_active, last_login`,
      [nextRole, nextActive, userId],
    );

    const u = updated.rows[0];
    return {
      id: u.id,
      fullName: u.full_name,
      email: u.email,
      role: u.role,
      isActive: u.is_active,
      lastLogin: u.last_login,
    };
  }
}
