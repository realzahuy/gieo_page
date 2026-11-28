import type { MemberStatus, ScopeType } from '@gieo/database';
import type { Request } from 'express';

export type RoleAssignment = {
  roleCode: string;
  scopeType: ScopeType;
  scopeId: string;
  permissions: string[];
};

export type AuthUser = {
  id: string;
  email: string;
  fullName: string;
  memberId: string | null;
  memberStatus: MemberStatus | null;
  permissions: Set<string>;
  assignments: RoleAssignment[];
};

export type AuthenticatedRequest = Request & {
  user: AuthUser;
  authSession: { id: string; csrfHash: string };
};
