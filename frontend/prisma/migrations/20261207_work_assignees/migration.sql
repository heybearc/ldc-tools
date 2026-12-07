CREATE TABLE "work_item_assignees" (
    "workItemId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "work_item_assignees_pkey" PRIMARY KEY ("workItemId","userId")
);

CREATE INDEX "work_item_assignees_userId_idx" ON "work_item_assignees"("userId");

ALTER TABLE "work_item_assignees" ADD CONSTRAINT "work_item_assignees_workItemId_fkey" FOREIGN KEY ("workItemId") REFERENCES "work_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "work_item_assignees" ADD CONSTRAINT "work_item_assignees_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "work_item_assignees" ("workItemId", "userId")
SELECT "id", "assigneeId" FROM "work_items" WHERE "assigneeId" IS NOT NULL
ON CONFLICT DO NOTHING;
