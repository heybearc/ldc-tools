import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { prisma } from '@/lib/prisma';
import { canAccessCG, getCGScope } from '@/lib/cg-scope';
import { userCanManageChats } from '@/lib/chat';

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!(await userCanManageChats(session.user.id))) {
      return NextResponse.json({ error: 'Unauthorized - Admin access required' }, { status: 403 });
    }
    const scope = await getCGScope();
    if (!scope?.constructionGroupId) {
      return NextResponse.json({ error: 'No construction group assigned' }, { status: 403 });
    }
    const channel = await prisma.chatChannel.findUnique({ where: { id: params.id } });
    if (!channel || !canAccessCG(scope, channel.constructionGroupId)) {
      return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
    }
    await prisma.chatChannel.delete({ where: { id: channel.id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Delete chat error:', error);
    return NextResponse.json({ error: 'Could not delete the chat' }, { status: 500 });
  }
}
