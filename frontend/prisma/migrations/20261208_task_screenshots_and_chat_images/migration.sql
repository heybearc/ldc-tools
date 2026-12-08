CREATE TABLE "work_item_step_images" (
    "id" TEXT NOT NULL,
    "stepId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileData" TEXT NOT NULL,

    CONSTRAINT "work_item_step_images_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "work_item_step_images_stepId_idx" ON "work_item_step_images"("stepId");

ALTER TABLE "work_item_step_images" ADD CONSTRAINT "work_item_step_images_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "work_item_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "process_step_images" (
    "id" TEXT NOT NULL,
    "stepId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileData" TEXT NOT NULL,

    CONSTRAINT "process_step_images_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "process_step_images_stepId_idx" ON "process_step_images"("stepId");

ALTER TABLE "process_step_images" ADD CONSTRAINT "process_step_images_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "process_steps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "chat_message_images" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileData" TEXT NOT NULL,

    CONSTRAINT "chat_message_images_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "chat_message_images_messageId_key" ON "chat_message_images"("messageId");

ALTER TABLE "chat_message_images" ADD CONSTRAINT "chat_message_images_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "chat_messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
