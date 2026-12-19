import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let mockPg: { query: jest.Mock };
  let jwtService: JwtService;

  beforeEach(() => {
    mockPg = { query: jest.fn() };
    jwtService = new JwtService({ secret: 'test-secret' });
    service = new AuthService(mockPg as any, jwtService);
  });

  it('registers a new member and returns sanitized user', async () => {
    mockPg.query
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            full_name: 'Selamawit Bekele',
            email: 'selam@codewarrior.org',
            role: 'MEMBER',
            is_active: true,
          },
        ],
      });

    const result = await service.register({
      fullName: 'Selamawit Bekele',
      email: 'selam@codewarrior.org',
      password: 'Password123',
    });

    expect(result.user.email).toBe('selam@codewarrior.org');
    expect(result.user.role).toBe('MEMBER');
  });

  it('throws ConflictException if email already exists', async () => {
    mockPg.query.mockResolvedValueOnce({ rows: [{ id: 1 }] });

    await expect(
      service.register({
        fullName: 'Test User',
        email: 'dup@codewarrior.org',
        password: 'Password123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('logs in valid user and returns JWT accessToken', async () => {
    const hash = await bcrypt.hash('Warrior@2026', 10);
    mockPg.query
      .mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            full_name: 'Admin User',
            email: 'admin@codewarrior.org',
            password_hash: hash,
            role: 'ADMIN_APPROVER',
            is_active: true,
          },
        ],
      })
      .mockResolvedValueOnce({ rows: [] });

    const res = await service.login({
      email: 'admin@codewarrior.org',
      password: 'Warrior@2026',
    });

    expect(res.accessToken).toBeDefined();
    expect(res.user.role).toBe('ADMIN_APPROVER');
  });

  it('rejects invalid password with UnauthorizedException', async () => {
    const hash = await bcrypt.hash('Warrior@2026', 10);
    mockPg.query.mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          full_name: 'Admin User',
          email: 'admin@codewarrior.org',
          password_hash: hash,
          role: 'ADMIN_APPROVER',
          is_active: true,
        },
      ],
    });

    await expect(
      service.login({
        email: 'admin@codewarrior.org',
        password: 'WrongPassword',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
