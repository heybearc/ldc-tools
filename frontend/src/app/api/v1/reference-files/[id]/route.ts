import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { prisma } from '@/lib/prisma';
import { canAccessCG, getCGScope } from '@/lib/cg-scope';
import { readMobileToken } from '@/lib/mobile-session';
import { requireMobileActor } from '@/lib/mobile-actor';

async function groupForRequest(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) {
    const scope = await getCGScope();
    if (!scope?.constructionGroupId) return { error: NextResponse.json({ error: 'No construction group assigned' }, { status: 403 }) };
    return { constructionGroupId: scope.constructionGroupId, check: (groupId: string) => canAccessCG(scope, groupId) };
  }
  if (readMobileToken(request.headers.get('authorization'))) {
    const access = await requireMobileActor(request);
    if ('error' in access) return { error: access.error };
    return {
      constructionGroupId: access.actor.constructionGroupId,
      check: (groupId: string) => groupId === access.actor.constructionGroupId,
    };
  }
  return { error: NextResponse.redirect(new URL('/auth/signin', request.url)) };
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const access = await groupForRequest(request);
  if ('error' in access) return access.error;
  const file = await prisma.referenceFile.findFirst({
    where: { id: params.id, constructionGroupId: access.constructionGroupId },
  });
  if (!file || !access.check(file.constructionGroupId)) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }
  const name = file.fileName.replace(/["\r\n]/g, '');
  return new NextResponse(Buffer.from(file.fileData, 'base64'), {
    headers: {
      'Content-Type': file.mimeType,
      'Content-Disposition': `inline; filename="${name}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
