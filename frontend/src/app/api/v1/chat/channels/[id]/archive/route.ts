import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { prisma } from '@/lib/prisma';
import { canAccessCG, getCGScope } from '@/lib/cg-scope';
import { archiveChannelForUser, restoreChannelForUser, userCanManageChats } from '@/lib/chat';

async function loadChannel(id: string) {
  const scope = await getCGScope();
  if (!scope?.constructionGroupId) {
    return { error: NextResponse.json({ error: 'No construction group assigned' }, { status: 403 }) };
  }
  const channel = await prisma.chatChannel.findUnique({ where: { id } });
  if (!channel || !canAccessCG(scope, channel.constructionGroupId)) {
    return { error: NextResponse.json({ error: 'Chat not found' }, { status: 404 }) };
  }
  return { channel };
}

function member(channel: { kind: string; directKey: string }, userId: string) {
  return channel.kind === 'TEAM' || channel.directKey.split(':').includes(userId);
}

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const loaded = await loadChannel(params.id);
    if ('error' in loaded) return loaded.error;
    if (!member(loaded.channel, session.user.id)) {
      return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
    }
    await archiveChannelForUser(loaded.channel.id, session.user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Archive chat error:', error);
    return NextResponse.json({ error: 'Could not archive the chat' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const loaded = await loadChannel(params.id);
    if ('error' in loaded) return loaded.error;
    const body = await request.json().catch(() => ({}));
    const requested = typeof body.userId === 'string' ? body.userId : '';
    const target = requested || session.user.id;
    if (target !== session.user.id) {
      if (!(await userCanManageChats(session.user.id))) {
        return NextResponse.json({ error: 'Unauthorized - Admin access required' }, { status: 403 });
      }
    } else if (!member(loaded.channel, session.user.id)) {
      return NextResponse.json({ error: 'Chat not found' }, { status: 404 });
    }
    await restoreChannelForUser(loaded.channel.id, target);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Restore chat error:', error);
    return NextResponse.json({ error: 'Could not restore the chat' }, { status: 500 });
  }
}
