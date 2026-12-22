-- AlterTable
ALTER TABLE "analysis"
    ADD COLUMN IF NOT EXISTS "shareId" TEXT,
    ADD COLUMN IF NOT EXISTS "isShared" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS "matchedSkills" JSONB,
    ADD COLUMN IF NOT EXISTS "missingSkillsDetails" JSONB,
    ADD COLUMN IF NOT EXISTS "roadmapDays" INTEGER NOT NULL DEFAULT 90,
    ADD COLUMN IF NOT EXISTS "roadmapPhases" JSONB;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "analysis_shareId_key" ON "analysis"("shareId");
