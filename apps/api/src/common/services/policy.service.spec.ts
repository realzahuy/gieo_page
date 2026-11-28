import { MemberStatus, ScopeType } from '@gieo/database';
import { PolicyService } from './policy.service';
import type { AuthUser } from '../types/auth.types';

const service = new PolicyService();
const user: AuthUser = {
  id: 'user-a',
  email: 'a@example.test',
  fullName: 'A',
  memberId: 'member-a',
  memberStatus: MemberStatus.ACTIVE,
  permissions: new Set(['project.read']),
  assignments: [
    {
      roleCode: 'PROJECT_ADMIN',
      scopeType: ScopeType.PROJECT,
      scopeId: 'project-a',
      permissions: ['project.read'],
    },
  ],
};

describe('PolicyService', () => {
  it('allows only the assigned project', () => {
    expect(service.hasScope(user, 'project.read', ScopeType.PROJECT, 'project-a')).toBe(true);
    expect(service.hasScope(user, 'project.read', ScopeType.PROJECT, 'project-b')).toBe(false);
    expect(service.scopedIds(user, 'project.read', ScopeType.PROJECT)).toEqual(['project-a']);
  });

  it('fails closed without a matching permission', () => {
    expect(service.hasScope(user, 'project.edit', ScopeType.PROJECT, 'project-a')).toBe(false);
    expect(() =>
      service.assertScope(user, 'project.edit', ScopeType.PROJECT, 'project-a'),
    ).toThrow();
  });

  it('recognizes a global permission without weakening other scopes', () => {
    const global = {
      ...user,
      assignments: [
        {
          roleCode: 'ADMIN',
          scopeType: ScopeType.GLOBAL,
          scopeId: '',
          permissions: ['project.read'],
        },
      ],
    };
    expect(service.hasScope(global, 'project.read', ScopeType.PROJECT, 'any-project')).toBe(true);
    expect(service.hasScope(global, 'event.read', ScopeType.EVENT, 'any-event')).toBe(false);
  });
});
