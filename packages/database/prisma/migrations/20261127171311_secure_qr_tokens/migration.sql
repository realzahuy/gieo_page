-- AlterTable
ALTER TABLE "Certificate" ADD COLUMN     "tokenCiphertext" TEXT;

-- AlterTable
ALTER TABLE "EventRegistration" ADD COLUMN     "tokenCiphertext" TEXT;

-- AlterTable
ALTER TABLE "Member" ADD COLUMN     "verificationTokenCiphertext" TEXT,
ADD COLUMN     "verificationTokenHash" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Member_verificationTokenHash_key" ON "Member"("verificationTokenHash");
