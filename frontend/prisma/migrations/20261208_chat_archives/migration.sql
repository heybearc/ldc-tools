CREATE TABLE "chat_archives" (
    "id" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "archivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_archives_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "chat_archives_channelId_userId_key" ON "chat_archives"("channelId", "userId");
CREATE INDEX "chat_archives_userId_idx" ON "chat_archives"("userId");

ALTER TABLE "chat_archives" ADD CONSTRAINT "chat_archives_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "chat_channels"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "chat_archives" ADD CONSTRAINT "chat_archives_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
