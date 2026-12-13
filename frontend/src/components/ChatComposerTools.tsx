'use client';

import { useState } from 'react';
import { CHAT_EMOJI } from '@/lib/chat-emoji';
import { GifPicker } from '@/components/GifPicker';

export function readPicture(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      reject(new Error('Use a PNG, JPEG, WEBP, or GIF'));
      return;
    }
    if (file.size > 1_500_000) {
      reject(new Error('That picture is larger than 1.5 MB'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read that picture'));
    reader.readAsDataURL(file);
  });
}

export function ChatComposerTools({
  disabled,
  onEmoji,
  onImage,
}: {
  disabled: boolean;
  onEmoji: (emoji: string) => void;
  onImage: (dataUrl: string) => void;
}) {
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [gifOpen, setGifOpen] = useState(false);

  return (
    <div className="relative flex items-center">
      <button
        type="button"
        disabled={disabled}
        aria-label="Add an emoji"
        onClick={() => setEmojiOpen((open) => !open)}
        className="min-h-[44px] min-w-[44px] rounded-full text-xl disabled:opacity-50"
      >
        😀
      </button>
      <button
        type="button"
        disabled={disabled}
        aria-label="Add a GIF"
        title="Search GIFs"
        onClick={() => {
          setEmojiOpen(false);
          setGifOpen((open) => !open);
        }}
        className="min-h-[44px] rounded-full px-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
      >
        GIF
      </button>
      {gifOpen && (
        <GifPicker
          onClose={() => setGifOpen(false)}
          onPick={(dataUrl) => {
            onImage(dataUrl);
            setGifOpen(false);
          }}
        />
      )}
      {emojiOpen && (
        <div className="absolute bottom-12 left-0 z-20 grid w-72 grid-cols-8 gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
          {CHAT_EMOJI.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="min-h-[36px] rounded text-lg hover:bg-slate-100"
              onClick={() => {
                onEmoji(emoji);
                setEmojiOpen(false);
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function PictureFrame({ src, alt }: { src: string; alt: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="block">
        <img src={src} alt={alt} className="h-16 w-24 rounded border border-gray-200 object-cover" />
      </button>
      {open && (
        <button
          type="button"
          aria-label="Close picture"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6"
          onClick={() => setOpen(false)}
        >
          <img src={src} alt={alt} className="max-h-full max-w-full object-contain" />
        </button>
      )}
    </>
  );
}
