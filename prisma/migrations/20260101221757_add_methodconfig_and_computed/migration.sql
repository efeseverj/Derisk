-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_RiskAnalysis" (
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
    "methodConfigJson" TEXT,
    "resultsJson" TEXT,
    "computed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_RiskAnalysis" ("createdAt", "det_term", "detection", "id", "method", "name", "occ_term", "occurrence", "rpn", "sev_term", "severity") SELECT "createdAt", "det_term", "detection", "id", "method", "name", "occ_term", "occurrence", "rpn", "sev_term", "severity" FROM "RiskAnalysis";
DROP TABLE "RiskAnalysis";
ALTER TABLE "new_RiskAnalysis" RENAME TO "RiskAnalysis";
CREATE UNIQUE INDEX "RiskAnalysis_name_key" ON "RiskAnalysis"("name");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
