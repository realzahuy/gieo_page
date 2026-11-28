import { IsBoolean, IsIn, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';

export class MemberReviewDto {
  @IsIn(['PENDING_REVIEW', 'NEEDS_INFO', 'ACTIVE', 'REJECTED', 'SUSPENDED']) status!:
    'PENDING_REVIEW' | 'NEEDS_INFO' | 'ACTIVE' | 'REJECTED' | 'SUSPENDED';
  @IsOptional() @IsString() @MaxLength(3000) note?: string;
}

export class ApplicationReviewDto {
  @IsIn(['NEEDS_INFO', 'APPROVED', 'REJECTED']) status!: 'NEEDS_INFO' | 'APPROVED' | 'REJECTED';
  @IsOptional() @IsString() @MaxLength(3000) note?: string;
}

export class CheckinDto {
  @IsString() @Length(32, 128) token!: string;
  @IsIn(['IN', 'OUT']) type!: 'IN' | 'OUT';
  @IsOptional() @IsBoolean() manual?: boolean;
  @IsOptional() @IsString() @MaxLength(1000) reason?: string;
}

export class ContributionReviewDto {
  @IsIn(['APPROVED', 'REJECTED']) status!: 'APPROVED' | 'REJECTED';
  @IsOptional() @IsString() @MaxLength(3000) note?: string;
}

export class CertificateIssueDto {
  @IsString() memberId!: string;
  @IsString() templateId!: string;
  @IsOptional() @IsString() eventId?: string;
  @IsString() @Length(4, 200) title!: string;
  @IsString() @Length(10, 4000) content!: string;
}

export class RevokeDto {
  @IsString() @Length(4, 1000) reason!: string;
}

export class AssignRoleDto {
  @IsString() userId!: string;
  @IsString() roleCode!: string;
  @IsIn(['GLOBAL', 'CHAPTER', 'PROJECT', 'EVENT', 'SELF']) scopeType!:
    'GLOBAL' | 'CHAPTER' | 'PROJECT' | 'EVENT' | 'SELF';
  @IsOptional() @IsString() @MaxLength(80) scopeId?: string;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}/u) validUntil?: string;
}
