import { NextResponse } from 'next/server';
import { imageDataUrl, type StoredImage } from '@/lib/image-data';

export function imageBytes(image: StoredImage) {
  return new NextResponse(Buffer.from(image.fileData, 'base64'), {
    headers: {
      'Content-Type': image.mimeType,
      'Cache-Control': 'private, max-age=86400',
    },
  });
}

export function imageJson(image: StoredImage) {
  return NextResponse.json({ dataUrl: imageDataUrl(image) });
}
