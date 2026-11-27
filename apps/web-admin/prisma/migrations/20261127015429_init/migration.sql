-- CreateEnum
CREATE TYPE "Role" AS ENUM ('LISTENER', 'EDITOR', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "AdPlacement" AS ENUM ('PLAYER_BANNER', 'FEED_CARD');

-- CreateEnum
CREATE TYPE "AdActionType" AS ENUM ('WHATSAPP', 'URL', 'PHONE');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('EVENT', 'WEEKLY_ACTIVITY', 'NOTICE');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "role" "Role" NOT NULL DEFAULT 'LISTENER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Device" (
    "id" TEXT NOT NULL,
    "expoPushToken" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "userId" TEXT,
    "lastActiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Device_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ad" (
    "id" TEXT NOT NULL,
    "sponsorName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "placement" "AdPlacement" NOT NULL,
    "actionType" "AdActionType" NOT NULL,
    "actionValue" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "impressionsCount" INTEGER NOT NULL DEFAULT 0,
    "clicksCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "type" "EventType" NOT NULL DEFAULT 'EVENT',
    "dayOfWeek" TEXT,
    "eventDate" TIMESTAMP(3),
    "location" TEXT,
    "imageUrl" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PastorMessage" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "author" TEXT NOT NULL DEFAULT 'Pastor Principal MICAPA',
    "body" TEXT NOT NULL,
    "coverImageUrl" TEXT,
    "audioUrl" TEXT,
    "videoUrl" TEXT,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PastorMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PushNotification" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "targetScreen" TEXT,
    "targetId" TEXT,
    "sentCount" INTEGER NOT NULL DEFAULT 0,
    "sentById" TEXT,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PushNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StationSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "stationName" TEXT NOT NULL DEFAULT 'Radio del Camino — MICAPA',
    "slogan" TEXT NOT NULL DEFAULT 'Conectándote Con El Cielo',
    "streamUrl" TEXT NOT NULL DEFAULT 'https://hoststream.micapa.net/listen/radiomicapa/radio.mp3',
    "nowPlayingUrl" TEXT NOT NULL DEFAULT 'https://hoststream.micapa.net/api/nowplaying/radiomicapa',
    "phone" TEXT DEFAULT '+504 2772-0872',
    "whatsapp" TEXT DEFAULT '+504 2772-0872',
    "address" TEXT DEFAULT 'Comayagua, Honduras',
    "showListenerCount" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StationSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Device_expoPushToken_key" ON "Device"("expoPushToken");

-- CreateIndex
CREATE INDEX "Device_platform_lastActiveAt_idx" ON "Device"("platform", "lastActiveAt");

-- CreateIndex
CREATE INDEX "Ad_isActive_startsAt_endsAt_placement_idx" ON "Ad"("isActive", "startsAt", "endsAt", "placement");

-- CreateIndex
CREATE INDEX "Event_isPublished_type_eventDate_idx" ON "Event"("isPublished", "type", "eventDate");

-- CreateIndex
CREATE UNIQUE INDEX "PastorMessage_slug_key" ON "PastorMessage"("slug");

-- CreateIndex
CREATE INDEX "PastorMessage_isPublished_publishedAt_idx" ON "PastorMessage"("isPublished", "publishedAt");

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
