import { ForbiddenException, Injectable } from '@nestjs/common';
import { ScopeType } from '@gieo/database';
import type { AuthUser } from '../types/auth.types';

@Injectable()
export class PolicyService {
  assertScope(user: AuthUser, permission: string, scopeType: ScopeType, scopeId: string) {
    if (!this.hasScope(user, permission, scopeType, scopeId)) {
      throw new ForbiddenException({
        code: 'SCOPE_DENIED',
        message: 'Dữ liệu nằm ngoài phạm vi được phân quyền.',
      });
    }
  }

  hasScope(user: AuthUser, permission: string, scopeType: ScopeType, scopeId: string) {
    return user.assignments.some((assignment) => {
      if (!assignment.permissions.includes(permission)) return false;
      if (assignment.scopeType === ScopeType.GLOBAL) return true;
      if (assignment.scopeType !== scopeType || assignment.scopeId !== scopeId) return false;
      if (scopeType === ScopeType.SELF) return scopeId === user.id || scopeId === user.memberId;
      return true;
    });
  }

  scopedIds(user: AuthUser, permission: string, scopeType: ScopeType): string[] | null {
    if (
      user.assignments.some(
        (entry) => entry.scopeType === ScopeType.GLOBAL && entry.permissions.includes(permission),
      )
    )
      return null;
    return user.assignments
      .filter(
        (entry) =>
          entry.scopeType === scopeType && entry.permissions.includes(permission) && entry.scopeId,
      )
      .map((entry) => entry.scopeId);
  }
}
