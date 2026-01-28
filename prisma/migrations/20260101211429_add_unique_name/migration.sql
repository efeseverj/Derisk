/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `RiskAnalysis` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "RiskAnalysis_name_key" ON "RiskAnalysis"("name");
