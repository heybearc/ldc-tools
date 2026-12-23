import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { loadDirectoryGroups } from '@/lib/directory-groups';
import { directorySections, personFromAssignment } from '@/lib/mobile-directory';
import { readMobileToken } from '@/lib/mobile-session';
import { mobileGateResponse, scopeForActor } from '@/lib/mobile-actor';
import { timingLabel } from '@/lib/work-items';
import { assignableUserWhere, canPostWork, canRequestWork } from '@/lib/work-item-access';
import { formatPhoneForDisplay } from '@/lib/phone-utils';
import { hiddenReleaseCheckWork } from '@/lib/release-check-cleanup';
import { assignedToUser, hasAssignee } from '@/lib/work-assignees';

const ROLE_LABEL: Record<string, string> = {
  TTO: 'Overseer',
  TTOA: 'Assistant',
  TT_SUPPORT: 'Support',
  TCO: 'Overseer',
  TCOA: 'Assistant',
  TC_SUPPORT: 'Support',
};

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  image: true,
  firstName: true,
  lastName: true,
  volunteer: { select: { phone: true } },
} as const;

export async function GET(request: NextRequest) {
  try {
    const token = readMobileToken(request.headers.get('authorization'));
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.user.findUnique({
      where: { id: token.id },
      select: { id: true, name: true, email: true, role: true, constructionGroupId: true, status: true },
    });
    const denied = mobileGateResponse(user);
    if (denied || !user?.constructionGroupId) {
      return denied ?? NextResponse.json({ error: 'No construction group assigned' }, { status: 403 });
    }

    const groupId = user.constructionGroupId;
    const workSelect = {
      id: true,
      title: true,
      detail: true,
      timingKind: true,
      processCadence: true,
      processSchedule: true,
      dueOn: true,
      createdAt: true,
      completedAt: true,
      assignee: { select: { name: true, email: true } },
      assigneeRows: {
        orderBy: { assignedAt: 'asc' as const },
        select: { user: { select: { name: true, email: true } } },
      },
      project: { select: { name: true } },
      steps: {
        orderBy: { position: 'asc' as const },
        select: { id: true, done: true },
      },
    } as const;
    const actorScope = scopeForActor({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      constructionGroupId: groupId,
    });
    const canAssign = await canPostWork(user.id, actorScope);
    const canRequest = canAssign || await canRequestWork(user.id, actorScope);
    const assignedWhere = {
      OR: [
        { assigneeId: { not: null } },
        { assigneeRows: { some: {} } },
      ],
    };
    const groupWhere = {
      constructionGroupId: groupId,
      status: 'OPEN' as const,
      ...hiddenReleaseCheckWork,
      OR: [
        { timingKind: { not: 'PROCESS' as const } },
        { processTemplateId: { not: null } },
      ],
    };
    const [work, available, assigned, groupOpen, closed, teammates, teams, groups] = await Promise.all([
      prisma.workItem.findMany({
        where: { constructionGroupId: groupId, status: 'OPEN', ...hiddenReleaseCheckWork, ...assignedToUser(user.id) },
        orderBy: [{ dueOn: 'asc' }, { createdAt: 'desc' }],
        take: 50,
        select: workSelect,
      }),
      prisma.workItem.findMany({
        where: { constructionGroupId: groupId, assigneeId: null, claimable: true, status: 'OPEN', ...hiddenReleaseCheckWork },
        orderBy: [{ dueOn: 'asc' }, { createdAt: 'desc' }],
        take: 50,
        select: workSelect,
      }),
      canAssign
        ? prisma.workItem.findMany({
            where: { constructionGroupId: groupId, status: 'OPEN', ...hiddenReleaseCheckWork, ...assignedWhere },
            orderBy: [{ dueOn: 'asc' }, { createdAt: 'desc' }],
            take: 150,
            select: workSelect,
          })
        : Promise.resolve([]),
      prisma.workItem.findMany({
        where: groupWhere,
        orderBy: [{ dueOn: 'asc' }, { createdAt: 'desc' }],
        take: 300,
        select: {
          ...workSelect,
          claimable: true,
          assigneeId: true,
          assigneeRows: {
            orderBy: { assignedAt: 'asc' as const },
            select: { userId: true, user: { select: { name: true, email: true } } },
          },
          notes: {
            where: { kind: 'HELP' as const, parentId: null, resolvedAt: null },
            select: { id: true },
            take: 1,
          },
        },
      }),
      prisma.workItem.findMany({
        where: {
          constructionGroupId: groupId,
          status: 'DONE',
          ...hiddenReleaseCheckWork,
          ...assignedToUser(user.id),
        },
        orderBy: [{ completedAt: 'desc' }, { createdAt: 'desc' }],
        take: 80,
        select: workSelect,
      }),
      canAssign
        ? prisma.user.findMany({
            where: assignableUserWhere(groupId),
            select: { id: true, name: true, email: true },
            orderBy: [{ name: 'asc' }, { email: 'asc' }],
          })
        : Promise.resolve([]),
      prisma.tradeTeam.findMany({
        where: { constructionGroupId: groupId, isActive: true },
        orderBy: { name: 'asc' },
        include: {
          oversight: {
            where: { isActive: true, endDate: null },
            include: {
              user: { select: USER_SELECT },
              contact: true,
            },
          },
          crews: {
            where: { isActive: true },
            orderBy: { name: 'asc' },
            include: {
              oversight: {
                where: { isActive: true, endDate: null },
                include: {
                  user: { select: USER_SELECT },
                  contact: true,
                },
              },
            },
          },
        },
      }),
      loadDirectoryGroups({
        userId: user.id,
        constructionGroupId: groupId,
        regionId: null,
        zoneId: null,
        branchId: null,
        userRole: '',
        canViewAllBranches: false,
        canViewAllZones: false,
        canViewZoneRegions: false,
        canManageCG: false,
      }),
    ]);

    const sections = directorySections(groups);
    const directoryTeams = teams.map((team) => ({
      id: team.id,
      name: team.name,
      people: team.oversight.map((row) => personFromAssignment({
        id: row.id,
        role: row.role,
        user: row.user
          ? { ...row.user, phone: formatPhoneForDisplay(row.user.volunteer?.phone) || null }
          : null,
        contact: row.contact
          ? { ...row.contact, phone: formatPhoneForDisplay(row.contact.phone) || null }
          : null,
      }, team.name, ROLE_LABEL[row.role] || row.role, { teamId: team.id })),
      crews: team.crews.map((crew) => ({
        id: crew.id,
        name: crew.name,
        people: crew.oversight.map((row) => personFromAssignment({
          id: row.id,
          role: row.role,
          user: row.user
            ? { ...row.user, phone: formatPhoneForDisplay(row.user.volunteer?.phone) || null }
            : null,
          contact: row.contact
            ? { ...row.contact, phone: formatPhoneForDisplay(row.contact.phone) || null }
            : null,
        }, `${team.name} · ${crew.name}`, ROLE_LABEL[row.role] || row.role, { teamId: team.id, crewId: crew.id })),
      })),
    }));
    const people = [
      ...sections.people,
      ...directoryTeams.flatMap((team) => [
        ...team.people,
        ...team.crews.flatMap((crew) => crew.people),
      ]),
    ];
    const mapWork = (item: typeof work[number]) => {
      const dueOn = item.dueOn ? item.dueOn.toISOString().slice(0, 10) : null;
      const people = item.assigneeRows.length > 0
        ? item.assigneeRows.map((row) => row.user)
        : (item.assignee ? [item.assignee] : []);
      return {
        id: item.id,
        title: item.title,
        detail: item.detail,
        timing: timingLabel(item.timingKind, dueOn, item.project?.name || null, item.processCadence, item.processSchedule),
        publishedAt: item.createdAt.toISOString(),
        completedAt: item.completedAt?.toISOString() || null,
        assignee: people.map((person) => person.name || person.email).join(', '),
        stepsDone: item.steps.filter((step) => step.done).length,
        stepsTotal: item.steps.length,
      };
    };

    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email },
      canAssign,
      canRequest,
      work: work.map(mapWork),
      assigned: work.map(mapWork),
      closed: closed.map(mapWork),
      teammates: teammates.map((person) => ({
        id: person.id,
        name: person.name || person.email,
        email: person.email,
      })),
      available: available.map(mapWork),
      groupOpen: groupOpen.map((item) => ({
        ...mapWork(item),
        claimable: item.claimable,
        unassigned: !hasAssignee(item),
        helpRequested: item.notes.length > 0,
      })),
      people,
      directory: {
        constructionGroup: sections.constructionGroup,
        personnel: sections.personnel,
        ancillary: sections.ancillary,
        teams: directoryTeams,
      },
    });
  } catch (error) {
    console.error('Mobile home error:', error);
    return NextResponse.json({ error: 'Could not load My Work and the directory. Try again in a moment.' }, { status: 500 });
  }
}
