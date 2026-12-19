import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export type UserRole = 'MEMBER' | 'ADMIN_APPROVER' | 'FINANCE_OFFICER';

export class RegisterDto {
  @IsString()
  @MinLength(2)
  fullName: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;
}

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(1)
  password: string;
}

export class UpdateUserRoleDto {
  @IsOptional()
  @IsIn(['MEMBER', 'ADMIN_APPROVER', 'FINANCE_OFFICER'])
  role?: UserRole;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
