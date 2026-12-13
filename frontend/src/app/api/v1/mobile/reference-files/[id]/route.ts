import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireMobileActor } from '@/lib/mobile-actor';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const access = await requireMobileActor(request);
  if ('error' in access) return access.error;
  const file = await prisma.referenceFile.findFirst({
    where: { id: params.id, constructionGroupId: access.actor.constructionGroupId },
  });
  if (!file) return NextResponse.json({ error: 'File not found' }, { status: 404 });
  return NextResponse.json({
    fileName: file.fileName,
    mimeType: file.mimeType,
    dataUrl: `data:${file.mimeType};base64,${file.fileData}`,
  });
}
