-- CreateTable
CREATE TABLE IF NOT EXISTS "analysis" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL DEFAULT '',
    "jobDescription" TEXT NOT NULL,
    "gapScore" INTEGER NOT NULL,
    "missingSkills" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "roadmap30" TEXT NOT NULL,
    "roadmap60" TEXT NOT NULL,
    "roadmap90" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analysis_pkey" PRIMARY KEY ("id")
);
