-- CreateTable
CREATE TABLE "RiskAnalysis" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "occurrence" INTEGER NOT NULL,
    "severity" INTEGER NOT NULL,
    "detection" INTEGER NOT NULL,
    "rpn" INTEGER NOT NULL,
    "occ_term" TEXT NOT NULL,
    "sev_term" TEXT NOT NULL,
    "det_term" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
