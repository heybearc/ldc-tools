import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { getCGScope } from '@/lib/cg-scope';
import { canPostWork } from '@/lib/work-item-access';
import { prisma } from '@/lib/prisma';
import { createReferenceLink } from '@/lib/reference-links';
import { parseReferenceUpload, storedReferencePath } from '@/lib/reference-file';
import { validateReference } from '@/lib/references';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const scope = await getCGScope();
    if (!scope?.constructionGroupId) {
      return NextResponse.json({ error: 'No construction group assigned' }, { status: 403 });
    }
    if (!(await canPostWork(session.user.id, scope))) {
      return NextResponse.json({ error: 'Personnel can add a reference' }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const parsedFile = parseReferenceUpload({
      fileName: typeof body.fileName === 'string' ? body.fileName : '',
      dataUrl: typeof body.dataUrl === 'string' ? body.dataUrl : '',
    });
    if (!parsedFile.ok) return NextResponse.json({ error: parsedFile.error }, { status: 400 });

    const file = await prisma.referenceFile.create({
      data: {
        constructionGroupId: scope.constructionGroupId,
        createdById: session.user.id,
        fileName: parsedFile.fileName,
        mimeType: parsedFile.mimeType,
        fileData: parsedFile.fileData,
      },
    });
    const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim() : parsedFile.fileName;
    const parsed = validateReference({
      title,
      url: storedReferencePath(file.id),
      note: body.note,
      category: body.category,
    });
    if (!parsed.ok) {
      await prisma.referenceFile.delete({ where: { id: file.id } });
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const link = await createReferenceLink({
      constructionGroupId: scope.constructionGroupId,
      createdById: session.user.id,
      value: parsed.value,
    });
    return NextResponse.json({ link }, { status: 201 });
  } catch (error) {
    console.error('Upload reference file error:', error);
    return NextResponse.json({ error: 'Could not store that file' }, { status: 500 });
  }
}
