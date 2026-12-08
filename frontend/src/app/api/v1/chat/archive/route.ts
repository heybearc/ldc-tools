import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { getCGScope } from '@/lib/cg-scope';
import { listManagedArchives, userCanManageChats } from '@/lib/chat';

export async function GET() {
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
    const archives = await listManagedArchives(scope.constructionGroupId, session.user.id);
    return NextResponse.json({ archives });
  } catch (error) {
    console.error('List chat archive error:', error);
    return NextResponse.json({ error: 'Could not load the archive' }, { status: 500 });
  }
}
