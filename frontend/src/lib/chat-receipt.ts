export type ReadStamp = { userId: string; readAt: string };

export type ChatReceipt = {
  deliveredAt: string;
  seenAt: string | null;
  seenCount: number;
  audienceCount: number;
};

export function receiptForOwnMessage(input: {
  createdAt: string;
  viewerId: string;
  audienceIds: string[];
  reads: ReadStamp[];
}): ChatReceipt {
  const created = new Date(input.createdAt).getTime();
  const audience = Array.from(new Set(input.audienceIds.filter((id) => id && id !== input.viewerId)));
  const seen = input.reads.filter((read) => {
    if (!audience.includes(read.userId)) return false;
    const at = new Date(read.readAt).getTime();
    return !Number.isNaN(created) && !Number.isNaN(at) && at >= created;
  });
  const seenAt = seen.reduce<string | null>((latest, read) => {
    if (!latest || read.readAt > latest) return read.readAt;
    return latest;
  }, null);
  return {
    deliveredAt: input.createdAt,
    seenAt,
    seenCount: seen.length,
    audienceCount: audience.length,
  };
}

export function freshReceipt(createdAt: string, audienceCount: number): ChatReceipt {
  return { deliveredAt: createdAt, seenAt: null, seenCount: 0, audienceCount };
}
