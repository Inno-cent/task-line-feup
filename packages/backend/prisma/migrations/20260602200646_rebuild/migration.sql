/*
  Warnings:

  - You are about to drop the column `branch` on the `Session` table. All the data in the column will be lost.
  - You are about to drop the column `filePath` on the `Session` table. All the data in the column will be lost.
  - You are about to drop the column `language` on the `Session` table. All the data in the column will be lost.
  - You are about to drop the column `repoName` on the `Session` table. All the data in the column will be lost.
  - You are about to drop the column `bullets` on the `Standup` table. All the data in the column will be lost.
  - Added the required column `projectName` to the `Session` table without a default value. This is not possible if the table is not empty.
  - Added the required column `content` to the `Standup` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Session" DROP COLUMN "branch",
DROP COLUMN "filePath",
DROP COLUMN "language",
DROP COLUMN "repoName",
ADD COLUMN     "filesPaths" TEXT[],
ADD COLUMN     "projectName" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Standup" DROP COLUMN "bullets",
ADD COLUMN     "content" TEXT NOT NULL;
