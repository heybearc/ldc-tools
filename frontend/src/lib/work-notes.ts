import { prisma } from '@/lib/prisma';
import { canEmailAddress } from '@/lib/reachable-email';
import { sendWorkHelpEmail } from '@/lib/work-completion-email';

const authorSelect = { id: true, name: true, email: true } as const;

export async function addWorkNote(input: {
  item: { id: string; constructionGroupId: string; title: string; detail: string };
  authorId: string;
  authorName: string | null;
  authorEmail: string | null;
  text: string;
  kind: 'NOTE' | 'HELP';
  parentId: string | null;
  sendEmail: boolean;
}) {
  if (input.parentId) {
    const parent = await prisma.workNote.findFirst({
      where: { id: input.parentId, workItemId: input.item.id, kind: 'HELP', parentId: null },
      select: { id: true },
    });
    if (!parent) return { error: 'That help request was not found', status: 400 as const };
  }

  const note = await prisma.workNote.create({
    data: {
      workItemId: input.item.id,
      authorId: input.authorId,
      parentId: input.parentId,
      kind: input.parentId ? 'NOTE' : input.kind,
      body: input.text,
    },
    include: { author: { select: authorSelect } },
  });

  let notified = 0;
  if (!input.parentId && input.kind === 'HELP' && input.sendEmail) {
    try {
      const [contacts, volunteers] = await Promise.all([
        prisma.personnelContact.findMany({
          where: {
            constructionGroupId: input.item.constructionGroupId,
            isActive: true,
            endDate: null,
            role: { in: ['PC', 'PCA'] },
          },
          select: { user: { select: { email: true } } },
        }),
        prisma.volunteerRole.findMany({
          where: {
            isActive: true,
            endDate: null,
            roleCode: { in: ['PC', 'PCA'] },
            volunteer: { isActive: true, constructionGroupId: input.item.constructionGroupId },
          },
          select: {
            volunteer: {
              select: {
                emailJw: true,
                emailPersonal: true,
                user: { select: { email: true } },
              },
            },
          },
        }),
      ]);
      const emails = new Set<string>();
      const addEmail = (email: string | null | undefined) => {
        if (canEmailAddress(email)) emails.add(email as string);
      };
      for (const contact of contacts) addEmail(contact.user.email);
      for (const role of volunteers) {
        addEmail(role.volunteer.user?.email);
        addEmail(role.volunteer.emailJw);
        addEmail(role.volunteer.emailPersonal);
      }
      if (input.authorEmail) emails.delete(input.authorEmail);
      notified = await sendWorkHelpEmail({
        to: Array.from(emails),
        title: input.item.title,
        detail: input.item.detail,
        message: input.text,
        askedByName: input.authorName || note.author.name || 'Someone',
      });
    } catch (emailError) {
      console.error('Work help email failed:', emailError);
    }
  }

  return {
    status: 201 as const,
    note: {
      id: note.id,
      parentId: note.parentId,
      kind: note.kind,
      body: note.body,
      resolvedAt: null,
      createdAt: note.createdAt.toISOString(),
      author: note.author,
      notified,
    },
  };
}
