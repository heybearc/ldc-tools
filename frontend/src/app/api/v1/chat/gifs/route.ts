import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-config';
import { readMobileToken } from '@/lib/mobile-session';
import { gifFileUrl, parseGifSearch } from '@/lib/gif-search';
import { parseImageDataUrl } from '@/lib/image-data';

async function signedIn(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) return true;
  return Boolean(readMobileToken(request.headers.get('authorization')));
}

export async function GET(request: NextRequest) {
  if (!(await signedIn(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const q = request.nextUrl.searchParams.get('q')?.trim() || '';
  if (!q) return NextResponse.json({ gifs: [] });
  try {
    const url = new URL('https://gifjif.com/api/search');
    url.searchParams.set('q', q.slice(0, 80));
    url.searchParams.set('limit', '12');
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return NextResponse.json({ error: 'GIF search is unavailable' }, { status: 502 });
    const payload = await response.json().catch(() => ({}));
    return NextResponse.json({ gifs: parseGifSearch(payload) });
  } catch (error) {
    console.error('GIF search error:', error);
    return NextResponse.json({ error: 'GIF search is unavailable' }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await signedIn(request))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const file = gifFileUrl(typeof body.url === 'string' ? body.url : '');
  if (!file) return NextResponse.json({ error: 'Choose a GIF from the search results' }, { status: 400 });
  try {
    const response = await fetch(file, { cache: 'no-store' });
    if (!response.ok) return NextResponse.json({ error: 'That GIF could not be loaded' }, { status: 502 });
    const headerType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const mime = headerType.startsWith('image/')
      ? headerType
      : file.endsWith('.webp') ? 'image/webp' : 'image/gif';
    const bytes = Buffer.from(await response.arrayBuffer());
    const dataUrl = `data:${mime};base64,${bytes.toString('base64')}`;
    const parsed = parseImageDataUrl(dataUrl);
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    return NextResponse.json({ image: dataUrl });
  } catch (error) {
    console.error('GIF import error:', error);
    return NextResponse.json({ error: 'That GIF could not be loaded' }, { status: 502 });
  }
}
