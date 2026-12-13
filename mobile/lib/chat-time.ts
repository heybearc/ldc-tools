export function formatChatWhen(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const day = date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  return `${day}, ${time}`;
}

export function receiptLine(receipt: {
  deliveredAt: string;
  seenAt: string | null;
  seenCount: number;
  audienceCount: number;
}) {
  const delivered = `Delivered ${formatChatWhen(receipt.deliveredAt)}`;
  if (!receipt.seenAt || receipt.seenCount === 0) return delivered;
  const who = receipt.audienceCount > 1 ? `Seen by ${receipt.seenCount}` : 'Seen';
  return `${delivered} · ${who} ${formatChatWhen(receipt.seenAt)}`;
}
