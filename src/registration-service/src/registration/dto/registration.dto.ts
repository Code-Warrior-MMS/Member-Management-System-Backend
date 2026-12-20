import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export type MembershipTier = 'STUDENT' | 'REGULAR' | 'CORPORATE';
export type MembershipStatus = 'PENDING' | 'APPROVED' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRED' | 'EXITED';
export type UserRole = 'MEMBER' | 'ADMIN_APPROVER' | 'FINANCE_OFFICER';

export class CreateMemberDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  fullName: string;

  @IsEmail()
  @MaxLength(180)
  email: string;

  @IsString()
  @IsOptional()
  @MaxLength(40)
  phone?: string;

  @IsString()
  @IsOptional()
  @MaxLength(120)
  organization?: string;

  @IsIn(['STUDENT', 'REGULAR', 'CORPORATE'])
  tier: MembershipTier;

  @IsString()
  @IsOptional()
  photoUrl?: string;
}

export class UpdateMemberStatusDto {
  @IsIn(['PENDING', 'APPROVED', 'ACTIVE', 'SUSPENDED', 'EXPIRED', 'EXITED'])
  status: MembershipStatus;

  @IsString()
  @IsOptional()
  expiryDate?: string;

  @IsString()
  @IsOptional()
  approvedAt?: string;
}
