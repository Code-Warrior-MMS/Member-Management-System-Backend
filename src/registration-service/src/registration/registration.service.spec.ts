import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PgService } from '../database/pg.service';
import { AuthPayload } from './auth.guard';
import { MemberRecord, RegistrationService } from './registration.service';

const sampleMember: MemberRecord = {
  id: 1,
  member_id: 'CW-2026-0001',
  user_id: 3,
  full_name: 'Dawit Mekonnen',
  email: 'member@codewarrior.org',
  phone: '+251911000001',
  organization: 'AASTU Software Engineering',
  tier: 'REGULAR',
  status: 'ACTIVE',
  photo_url: null,
  approved_at: '2026-12-01T08:00:00.000Z',
  expiry_date: '2027-12-01',
  created_at: '2026-11-28T08:00:00.000Z',
  updated_at: '2026-12-01T08:00:00.000Z',
};

const memberUser: AuthPayload = {
  sub: 3,
  email: 'member@codewarrior.org',
  role: 'MEMBER',
  fullName: 'Dawit Mekonnen',
};

const otherMemberUser: AuthPayload = {
  sub: 99,
  email: 'other@codewarrior.org',
  role: 'MEMBER',
  fullName: 'Other User',
};

const adminUser: AuthPayload = {
  sub: 1,
  email: 'admin@codewarrior.org',
  role: 'ADMIN_APPROVER',
  fullName: 'Abebe Kebede',
};

describe('RegistrationService', () => {
  let service: RegistrationService;
  let pg: { query: jest.Mock };

  beforeEach(() => {
    pg = { query: jest.fn() };
    service = new RegistrationService(pg as unknown as PgService);
  });

  it('generates formatted unique member IDs', async () => {
    pg.query.mockResolvedValueOnce({ rows: [{ next_num: '42' }] });
    const id = await service.generateMemberId(2026);
    expect(id).toBe('CW-2026-0042');
  });

  it('creates a new member registration with PENDING status', async () => {
    pg.query
      .mockResolvedValueOnce({ rows: [] }) // duplicate check
      .mockResolvedValueOnce({ rows: [{ next_num: '5' }] }) // generateMemberId
      .mockResolvedValueOnce({
        rows: [
          {
            ...sampleMember,
            id: 5,
            member_id: 'CW-2026-0005',
            email: 'new@codewarrior.org',
            status: 'PENDING',
            approved_at: null,
            expiry_date: null,
          },
        ],
      });

    const created = await service.createMember({
      fullName: 'New Member',
      email: 'NEW@codewarrior.org',
      phone: '+251911000099',
      organization: 'AASTU',
      tier: 'STUDENT',
    });

    expect(created.memberId).toBe('CW-2026-0005');
    expect(created.status).toBe('PENDING');
    expect(created.email).toBe('new@codewarrior.org');
  });

  it('throws ConflictException on duplicate email registration', async () => {
    pg.query.mockResolvedValueOnce({ rows: [{ id: 1 }] });

    await expect(
      service.createMember({
        fullName: 'Dawit',
        email: 'member@codewarrior.org',
        tier: 'REGULAR',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('generates a valid QR code data URL for the owner', async () => {
    pg.query.mockResolvedValueOnce({ rows: [sampleMember] });

    const card = await service.getQrCard('CW-2026-0001', memberUser);
    expect(card.member.memberId).toBe('CW-2026-0001');
    expect(card.qrCodeDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(card.qrPayload.status).toBe('ACTIVE');
    expect(card.qrPayload.expiryDate).toBe('2027-12-01');
  });

  it('forbids another member from accessing someone else’s QR card', async () => {
    pg.query.mockResolvedValueOnce({ rows: [sampleMember] });

    await expect(service.getQrCard('CW-2026-0001', otherMemberUser)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('allows admin to view any member profile', async () => {
    pg.query.mockResolvedValueOnce({ rows: [sampleMember] });

    const member = await service.getMember('1', adminUser);
    expect(member.email).toBe('member@codewarrior.org');
  });

  it('throws NotFoundException when member does not exist', async () => {
    pg.query.mockResolvedValueOnce({ rows: [] });

    await expect(service.getMember('CW-2026-9999', adminUser)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('updates member status and sets approvedAt when transitioning to APPROVED', async () => {
    pg.query
      .mockResolvedValueOnce({
        rows: [{ ...sampleMember, status: 'PENDING', approved_at: null, expiry_date: null }],
      })
      .mockResolvedValueOnce({
        rows: [{ ...sampleMember, status: 'APPROVED', expiry_date: '2027-12-18' }],
      });

    const updated = await service.updateStatus('CW-2026-0001', {
      status: 'APPROVED',
      expiryDate: '2027-12-18',
    });

    expect(updated.status).toBe('APPROVED');
    expect(updated.expiryDate).toBe('2027-12-18');
  });
});
