import { prisma } from '@/lib/prisma';
import type { CGScope } from '@/lib/cg-scope';
import { isPersonnelRole, PERSONNEL_ROLE_CODES } from '@/lib/work-items';

const ASSIGNABLE_STATUS = ['ACTIVE', 'INVITED'] as const;

function userInGroupWhere(constructionGroupId: string) {
  return {
    status: 'ACTIVE' as const,
    OR: [
      { volunteer: { isActive: true, constructionGroupId } },
      { volunteerId: null, constructionGroupId },
    ],
  };
}

/** Signed-in accounts plus the Personnel team, including invited accounts and contacts whose volunteer record is inactive. */
export function assignableUserWhere(constructionGroupId: string) {
  const personnelRole = {
    isActive: true,
    endDate: null,
    roleCode: { in: [...PERSONNEL_ROLE_CODES] },
  };
  return {
    OR: [
      userInGroupWhere(constructionGroupId),
      {
        status: { in: [...ASSIGNABLE_STATUS] },
        OR: [
          {
            personnelContacts: {
              some: { isActive: true, endDate: null, constructionGroupId },
            },
          },
          {
            volunteer: {
              isActive: true,
              constructionGroupId,
              roles: { some: personnelRole },
            },
          },
        ],
      },
    ],
  };
}

export async function isPersonnelLead(userId: string, constructionGroupId: string): Promise<boolean> {
  const [contact, volunteerRole] = await Promise.all([
    prisma.personnelContact.findFirst({
      where: {
        userId,
        constructionGroupId,
        isActive: true,
        endDate: null,
        role: { in: ['PC', 'PCA'] },
      },
      select: { id: true },
    }),
    prisma.volunteerRole.findFirst({
      where: {
        isActive: true,
        endDate: null,
        roleCode: { in: ['PC', 'PCA'] },
        volunteer: {
          isActive: true,
          constructionGroupId,
          user: { id: userId },
        },
      },
      select: { id: true },
    }),
  ]);
  return Boolean(contact || volunteerRole);
}

export function canEditWorkItem(input: {
  userId: string;
  userEmail: string | null | undefined;
  userRole: string;
  personnelLead: boolean;
  createdById: string;
  requestorEmail: string | null;
}): boolean {
  if (input.userRole === 'SUPER_ADMIN' || input.userRole === 'ADMIN') return true;
  if (input.personnelLead) return true;
  if (input.createdById === input.userId) return true;
  const email = (input.userEmail || '').trim().toLowerCase();
  const requestor = (input.requestorEmail || '').trim().toLowerCase();
  return Boolean(email && requestor && email === requestor);
}

const RUN_ROLE_CODES = ['PC', 'PCA', 'CGO', 'ACGO', 'CGOA', 'TTO', 'TTOA', 'TCO', 'TCOA'] as const;

/** Admin, overseer, or assistant. Support is not included. The assignee is checked separately. */
export async function canRunWork(userId: string, scope: CGScope): Promise<boolean> {
  if (scope.userRole === 'SUPER_ADMIN' || scope.userRole === 'ADMIN') return true;
  if (!scope.constructionGroupId) return false;
  const constructionGroupId = scope.constructionGroupId;
  const [contact, volunteerRole] = await Promise.all([
    prisma.personnelContact.findFirst({
      where: {
        userId,
        constructionGroupId,
        isActive: true,
        endDate: null,
        role: { in: ['PC', 'PCA'] },
      },
      select: { id: true },
    }),
    prisma.volunteerRole.findFirst({
      where: {
        isActive: true,
        endDate: null,
        roleCode: { in: [...RUN_ROLE_CODES] },
        volunteer: {
          isActive: true,
          constructionGroupId,
          user: { id: userId },
        },
      },
      select: { id: true },
    }),
  ]);
  return Boolean(contact || volunteerRole);
}

const CG_REQUEST_ROLE_CODES = ['CGO', 'ACGO', 'CGOA', 'CG-Support', 'CGO-Support', 'CG_SUPPORT', 'CGS', 'CGS-Support'] as const;

/** Construction group oversight and staff, plus anyone an admin granted request access. Personnel can already add work. */
export async function canRequestWork(userId: string, scope: CGScope): Promise<boolean> {
  if (await canPostWork(userId, scope)) return true;
  if (!scope.constructionGroupId) return false;
  const constructionGroupId = scope.constructionGroupId;
  const [granted, volunteerRole] = await Promise.all([
    prisma.user.findFirst({
      where: { id: userId, canRequestWork: true },
      select: { id: true },
    }),
    prisma.volunteerRole.findFirst({
      where: {
        isActive: true,
        endDate: null,
        roleCode: { in: [...CG_REQUEST_ROLE_CODES] },
        volunteer: {
          isActive: true,
          constructionGroupId,
          user: { id: userId },
        },
      },
      select: { id: true },
    }),
  ]);
  return Boolean(granted || volunteerRole);
}

export function workRequestFromActor(
  input: {
    claimable: boolean;
    assigneeId: string | null;
    assigneeIds: string[];
    requestorName: string | null;
    requestorEmail: string | null;
  },
  actor: { name: string | null; email: string },
) {
  return {
    ...input,
    claimable: false,
    assigneeId: null,
    assigneeIds: [] as string[],
    requestorName: actor.name || actor.email,
    requestorEmail: actor.email,
  };
}

export async function canPostWork(userId: string, scope: CGScope): Promise<boolean> {
  if (!scope.constructionGroupId) return false;
  if (scope.userRole === 'SUPER_ADMIN' || scope.userRole === 'ADMIN') return true;

  const constructionGroupId = scope.constructionGroupId;
  const [contact, volunteerRole] = await Promise.all([
    prisma.personnelContact.findFirst({
      where: {
        userId,
        constructionGroupId,
        isActive: true,
        endDate: null,
        role: { in: ['PC', 'PCA', 'PC_SUPPORT'] },
      },
      select: { id: true },
    }),
    prisma.volunteerRole.findFirst({
      where: {
        isActive: true,
        endDate: null,
        roleCode: { in: ['PC', 'PCA', 'PC-Support', 'PC_SUPPORT'] },
        volunteer: {
          isActive: true,
          constructionGroupId,
          user: { id: userId },
        },
      },
      select: { id: true, roleCode: true },
    }),
  ]);

  return Boolean(contact) || (volunteerRole ? isPersonnelRole(volunteerRole.roleCode) : false);
}

export async function activeUserInGroup(userId: string, constructionGroupId: string) {
  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      ...assignableUserWhere(constructionGroupId),
    },
    select: { id: true, name: true, email: true, role: true },
  });
  return user;
}

export { userInGroupWhere };

export async function projectInGroup(projectId: string, constructionGroupId: string) {
  return prisma.project.findFirst({
    where: { id: projectId, constructionGroupId, isActive: true },
    select: { id: true, name: true },
  });
}
