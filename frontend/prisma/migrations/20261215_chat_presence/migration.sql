CREATE TYPE "ChatPresenceChoice" AS ENUM ('AUTO', 'AVAILABLE', 'AWAY', 'BUSY', 'DO_NOT_DISTURB', 'BE_RIGHT_BACK', 'OFFLINE');

CREATE TABLE "chat_presence" (
    "userId" TEXT NOT NULL,
    "choice" "ChatPresenceChoice" NOT NULL DEFAULT 'AUTO',
    "message" TEXT,
    "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chat_presence_pkey" PRIMARY KEY ("userId")
);

ALTER TABLE "chat_presence" ADD CONSTRAINT "chat_presence_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
