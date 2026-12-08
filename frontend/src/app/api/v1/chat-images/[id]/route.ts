import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { prisma } from '@/lib/prisma';
import { canAccessCG, getCGScope } from '@/lib/cg-scope';
import { imageBytes } from '@/lib/image-response';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const scope = await getCGScope();
  if (!scope?.constructionGroupId) return NextResponse.json({ error: 'No construction group assigned' }, { status: 403 });

  const image = await prisma.chatMessageImage.findUnique({
    where: { id: params.id },
    include: { message: { select: { channel: true } } },
  });
  const channel = image?.message.channel;
  if (!image || !channel || !canAccessCG(scope, channel.constructionGroupId)) {
    return NextResponse.json({ error: 'Picture not found' }, { status: 404 });
  }
  if (channel.kind === 'DIRECT' && !channel.directKey.split(':').includes(session.user.id)) {
    return NextResponse.json({ error: 'Picture not found' }, { status: 404 });
  }
  return imageBytes(image);
}
