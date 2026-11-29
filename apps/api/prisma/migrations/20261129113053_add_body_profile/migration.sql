-- CreateTable
CREATE TABLE "BodyProfile" (
    "userId" UUID NOT NULL,
    "heightCm" INTEGER,
    "bustCm" INTEGER,
    "waistCm" INTEGER,
    "hipsCm" INTEGER,
    "shoulderCm" INTEGER,
    "inseamCm" INTEGER,
    "skinTone" TEXT,
    "dollBase" TEXT NOT NULL DEFAULT 'default',
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "BodyProfile_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "BodyProfile" ADD CONSTRAINT "BodyProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
