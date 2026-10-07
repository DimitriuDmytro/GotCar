-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "phone" TEXT,
    "role" TEXT NOT NULL DEFAULT 'USER',
    "isEmailVerified" BOOLEAN NOT NULL DEFAULT false,
    "isPhoneVerified" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "mfaSecret" TEXT,
    "mfaEnabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "avatarUrl" TEXT,
    "city" TEXT,
    "notificationEmail" BOOLEAN NOT NULL DEFAULT true,
    "notificationPush" BOOLEAN NOT NULL DEFAULT true,
    "notificationPriceDrop" BOOLEAN NOT NULL DEFAULT true,
    "notificationNewMatch" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminLog" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "metadata" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Brand" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "logoUrl" TEXT,
    "isPopular" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Model" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "bodyTypeDefault" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Model_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Generation" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "yearFrom" INTEGER NOT NULL,
    "yearTo" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Generation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Listing" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "generationId" TEXT,
    "year" INTEGER NOT NULL,
    "month" INTEGER,
    "priceUsd" INTEGER NOT NULL,
    "priceUah" INTEGER NOT NULL,
    "isPriceNegotiable" BOOLEAN NOT NULL DEFAULT false,
    "mileage" INTEGER NOT NULL,
    "bodyType" TEXT NOT NULL,
    "fuelType" TEXT NOT NULL,
    "engineVolume" TEXT NOT NULL,
    "enginePower" INTEGER,
    "enginePowerKw" INTEGER,
    "engineType" TEXT,
    "cylindersCount" INTEGER,
    "aspiration" TEXT,
    "hybridType" TEXT,
    "fuelConsumptionCity" DOUBLE PRECISION,
    "fuelConsumptionHighway" DOUBLE PRECISION,
    "fuelConsumptionCombined" DOUBLE PRECISION,
    "ecoStandard" TEXT,
    "gearbox" TEXT NOT NULL,
    "gearsCount" INTEGER,
    "driveType" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "doorsCount" INTEGER,
    "seatsCount" INTEGER,
    "condition" TEXT,
    "originCountry" TEXT,
    "firstRegistrationCountry" TEXT,
    "ownersCount" INTEGER,
    "hasAccident" BOOLEAN NOT NULL DEFAULT false,
    "accidentDescription" TEXT,
    "technicalCondition" TEXT,
    "isCustomsCleared" BOOLEAN NOT NULL DEFAULT true,
    "hasServiceBook" BOOLEAN NOT NULL DEFAULT false,
    "features" TEXT,
    "vin" TEXT NOT NULL,
    "vinVerified" BOOLEAN NOT NULL DEFAULT false,
    "vinData" TEXT,
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isHot" BOOLEAN NOT NULL DEFAULT false,
    "isBoostEnabled" BOOLEAN NOT NULL DEFAULT false,
    "badge" TEXT,
    "oldPriceUsd" INTEGER,
    "discountUntil" TIMESTAMP(3),
    "boostLikes" INTEGER NOT NULL DEFAULT 0,
    "viewersNow" INTEGER,
    "viewsCount" INTEGER NOT NULL DEFAULT 0,
    "contactClicksCount" INTEGER NOT NULL DEFAULT 0,
    "sharesCount" INTEGER NOT NULL DEFAULT 0,
    "isTelegramPublished" BOOLEAN NOT NULL DEFAULT false,
    "telegramPublishedAt" TIMESTAMP(3),
    "telegramMessageId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Listing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ListingPhoto" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "isMain" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ListingPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ListingVideo" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "title" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ListingVideo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Favorite" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Favorite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Like" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Like_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comparison" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Comparison_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavedSearch" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "criteria" TEXT NOT NULL,
    "notifyEmail" BOOLEAN NOT NULL DEFAULT true,
    "notifyPush" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedSearch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "linkUrl" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ListingView" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "userId" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ListingView_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PageView" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "userId" TEXT,
    "path" TEXT NOT NULL,
    "title" TEXT,
    "referrer" TEXT,
    "device" TEXT,
    "browser" TEXT,
    "os" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PageView_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnalyticsEvent" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "userId" TEXT,
    "category" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "label" TEXT,
    "metadata" TEXT,
    "path" TEXT,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnalyticsEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VinCheck" (
    "id" TEXT NOT NULL,
    "vin" TEXT NOT NULL,
    "requestedBy" TEXT,
    "status" TEXT NOT NULL,
    "data" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VinCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Conversation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "listingId" TEXT,
    "submissionId" TEXT,
    "subject" TEXT,
    "lastMessageText" TEXT,
    "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unreadUserCount" INTEGER NOT NULL DEFAULT 0,
    "unreadAdminCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "attachmentUrl" TEXT,
    "attachmentType" TEXT NOT NULL DEFAULT 'NONE',
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VehicleSubmissionRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "contactMethod" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "mileage" INTEGER NOT NULL,
    "price" INTEGER NOT NULL,
    "city" TEXT NOT NULL,
    "vin" TEXT NOT NULL,
    "vinVerified" BOOLEAN NOT NULL DEFAULT false,
    "vinData" TEXT,
    "description" TEXT,
    "photos" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "adminNotes" TEXT,
    "createdListingId" TEXT,
    "specs" TEXT,
    "features" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VehicleSubmissionRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Report" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "userId" TEXT,
    "reason" TEXT NOT NULL,
    "comment" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT NOT NULL,
    "isModerated" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContactSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "phone" TEXT NOT NULL DEFAULT '+380 99 491 42 88',
    "whatsapp" TEXT NOT NULL DEFAULT 'https://wa.me/380994914288',
    "viber" TEXT NOT NULL DEFAULT 'viber://chat?number=%2B380994914288',
    "telegram" TEXT NOT NULL DEFAULT 'https://t.me/gotcarofficial',
    "instagram" TEXT NOT NULL DEFAULT 'https://www.instagram.com/gotcar.official',
    "threads" TEXT NOT NULL DEFAULT 'https://www.threads.net/@gotcar.official',
    "email" TEXT NOT NULL DEFAULT 'gotcarofficial@gmail.com',
    "address" TEXT NOT NULL DEFAULT '',
    "workingHours" TEXT NOT NULL DEFAULT 'Пн-Сб: 09:00 - 20:00, Нд: 10:00 - 18:00',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContactSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "heroTitle" TEXT NOT NULL DEFAULT 'Знайди автомобіль своєї мрії',
    "heroSubtitle" TEXT NOT NULL DEFAULT 'Переглядай перевірені пропозиції та знаходь авто без зайвих складнощів.',
    "usdToUahRate" DOUBLE PRECISION NOT NULL DEFAULT 41.5,
    "eurToUsdRate" DOUBLE PRECISION NOT NULL DEFAULT 1.08,
    "showViewsToPublic" BOOLEAN NOT NULL DEFAULT false,
    "showLikesToPublic" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_userId_key" ON "UserProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Brand_name_key" ON "Brand"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Brand_slug_key" ON "Brand"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Model_brandId_name_key" ON "Model"("brandId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Listing_slug_key" ON "Listing"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Favorite_userId_listingId_key" ON "Favorite"("userId", "listingId");

-- CreateIndex
CREATE UNIQUE INDEX "Like_userId_listingId_key" ON "Like"("userId", "listingId");

-- CreateIndex
CREATE UNIQUE INDEX "Comparison_userId_listingId_key" ON "Comparison"("userId", "listingId");

-- CreateIndex
CREATE INDEX "PageView_createdAt_idx" ON "PageView"("createdAt");

-- CreateIndex
CREATE INDEX "PageView_visitorId_idx" ON "PageView"("visitorId");

-- CreateIndex
CREATE INDEX "PageView_path_idx" ON "PageView"("path");

-- CreateIndex
CREATE INDEX "AnalyticsEvent_createdAt_idx" ON "AnalyticsEvent"("createdAt");

-- CreateIndex
CREATE INDEX "AnalyticsEvent_category_idx" ON "AnalyticsEvent"("category");

-- CreateIndex
CREATE INDEX "AnalyticsEvent_action_idx" ON "AnalyticsEvent"("action");

-- CreateIndex
CREATE INDEX "AnalyticsEvent_visitorId_idx" ON "AnalyticsEvent"("visitorId");

-- AddForeignKey
ALTER TABLE "UserProfile" ADD CONSTRAINT "UserProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminLog" ADD CONSTRAINT "AdminLog_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Model" ADD CONSTRAINT "Model_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Generation" ADD CONSTRAINT "Generation_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Listing" ADD CONSTRAINT "Listing_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Listing" ADD CONSTRAINT "Listing_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "Model"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Listing" ADD CONSTRAINT "Listing_generationId_fkey" FOREIGN KEY ("generationId") REFERENCES "Generation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ListingPhoto" ADD CONSTRAINT "ListingPhoto_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ListingVideo" ADD CONSTRAINT "ListingVideo_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Favorite" ADD CONSTRAINT "Favorite_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Like" ADD CONSTRAINT "Like_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Like" ADD CONSTRAINT "Like_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comparison" ADD CONSTRAINT "Comparison_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comparison" ADD CONSTRAINT "Comparison_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedSearch" ADD CONSTRAINT "SavedSearch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ListingView" ADD CONSTRAINT "ListingView_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ListingView" ADD CONSTRAINT "ListingView_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PageView" ADD CONSTRAINT "PageView_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnalyticsEvent" ADD CONSTRAINT "AnalyticsEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VehicleSubmissionRequest" ADD CONSTRAINT "VehicleSubmissionRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ==============================================================================
-- 1. Storage Bucket: vehicle-photos
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'vehicle-photos',
    'vehicle-photos',
    true,
    20971520,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/avif']
)
ON CONFLICT (id) DO UPDATE SET public = true;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public read vehicle photos' AND tablename = 'objects') THEN
    CREATE POLICY "Public read vehicle photos" ON storage.objects FOR SELECT USING (bucket_id = 'vehicle-photos');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow uploads to vehicle photos' AND tablename = 'objects') THEN
    CREATE POLICY "Allow uploads to vehicle photos" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'vehicle-photos');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow updates to vehicle photos' AND tablename = 'objects') THEN
    CREATE POLICY "Allow updates to vehicle photos" ON storage.objects FOR UPDATE USING (bucket_id = 'vehicle-photos');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow deletions to vehicle photos' AND tablename = 'objects') THEN
    CREATE POLICY "Allow deletions to vehicle photos" ON storage.objects FOR DELETE USING (bucket_id = 'vehicle-photos');
  END IF;
END
$$;

-- ==============================================================================
-- 2. Enable Row Level Security (RLS) on ALL tables
-- ==============================================================================
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AdminLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Brand" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Model" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Generation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Listing" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ListingPhoto" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ListingVideo" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Favorite" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Like" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Comparison" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SavedSearch" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Notification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ListingView" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PageView" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AnalyticsEvent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VinCheck" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Conversation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Message" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VehicleSubmissionRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Report" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Review" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ContactSettings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SiteSettings" ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 3. Granular RLS Policies
-- ==============================================================================
-- Public catalog reading
CREATE POLICY "Public read Brand" ON "Brand" FOR SELECT USING (true);
CREATE POLICY "Public read Model" ON "Model" FOR SELECT USING (true);
CREATE POLICY "Public read Generation" ON "Generation" FOR SELECT USING (true);

-- Listings: Published listings are public; drafts/hidden only visible to service_role or admin
CREATE POLICY "Public read published listings" ON "Listing" FOR SELECT USING (status = 'PUBLISHED' OR auth.role() = 'service_role');
CREATE POLICY "Public read photos" ON "ListingPhoto" FOR SELECT USING (true);
CREATE POLICY "Public read videos" ON "ListingVideo" FOR SELECT USING (true);

-- Settings
CREATE POLICY "Public read ContactSettings" ON "ContactSettings" FOR SELECT USING (true);
CREATE POLICY "Public read SiteSettings" ON "SiteSettings" FOR SELECT USING (true);

-- Analytics & Tracking: Public insert, private read
CREATE POLICY "Public insert PageView" ON "PageView" FOR INSERT WITH CHECK (true);
CREATE POLICY "Public insert AnalyticsEvent" ON "AnalyticsEvent" FOR INSERT WITH CHECK (true);
CREATE POLICY "Public insert ListingView" ON "ListingView" FOR INSERT WITH CHECK (true);

-- Vehicle submissions (Sell page)
CREATE POLICY "Public insert VehicleSubmissionRequest" ON "VehicleSubmissionRequest" FOR INSERT WITH CHECK (true);
CREATE POLICY "Owner read VehicleSubmissionRequest" ON "VehicleSubmissionRequest" FOR SELECT USING (auth.uid()::text = "userId" OR auth.role() = 'service_role');

-- User Personal Data
CREATE POLICY "User read own User" ON "User" FOR SELECT USING (auth.uid()::text = "id" OR auth.role() = 'service_role');
CREATE POLICY "User update own User" ON "User" FOR UPDATE USING (auth.uid()::text = "id" OR auth.role() = 'service_role');
CREATE POLICY "User read own Profile" ON "UserProfile" FOR SELECT USING (auth.uid()::text = "userId" OR auth.role() = 'service_role');
CREATE POLICY "User update own Profile" ON "UserProfile" FOR UPDATE USING (auth.uid()::text = "userId" OR auth.role() = 'service_role');

-- User Interactions
CREATE POLICY "User own Favorites" ON "Favorite" FOR ALL USING (auth.uid()::text = "userId" OR auth.role() = 'service_role');
CREATE POLICY "User own Likes" ON "Like" FOR ALL USING (auth.uid()::text = "userId" OR auth.role() = 'service_role');
CREATE POLICY "User own Comparisons" ON "Comparison" FOR ALL USING (auth.uid()::text = "userId" OR auth.role() = 'service_role');
CREATE POLICY "User own SavedSearches" ON "SavedSearch" FOR ALL USING (auth.uid()::text = "userId" OR auth.role() = 'service_role');
CREATE POLICY "User own Notifications" ON "Notification" FOR ALL USING (auth.uid()::text = "userId" OR auth.role() = 'service_role');

-- Chat
CREATE POLICY "User own Conversation" ON "Conversation" FOR ALL USING (auth.uid()::text = "userId" OR auth.role() = 'service_role');
CREATE POLICY "User own Message" ON "Message" FOR ALL USING (auth.uid()::text = "senderId" OR auth.role() = 'service_role');

-- Reports & Reviews
CREATE POLICY "Public insert Report" ON "Report" FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read moderated Review" ON "Review" FOR SELECT USING ("isModerated" = true OR auth.role() = 'service_role');
CREATE POLICY "User insert Review" ON "Review" FOR INSERT WITH CHECK (auth.uid()::text = "userId" OR auth.role() = 'service_role');

-- Service role full access fallback
CREATE POLICY "Service role full User" ON "User" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full UserProfile" ON "UserProfile" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full AdminLog" ON "AdminLog" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full Brand" ON "Brand" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full Model" ON "Model" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full Generation" ON "Generation" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full Listing" ON "Listing" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full ListingPhoto" ON "ListingPhoto" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full ListingVideo" ON "ListingVideo" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full Favorite" ON "Favorite" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full Like" ON "Like" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full Comparison" ON "Comparison" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full SavedSearch" ON "SavedSearch" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full Notification" ON "Notification" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full ListingView" ON "ListingView" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full PageView" ON "PageView" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full AnalyticsEvent" ON "AnalyticsEvent" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full VinCheck" ON "VinCheck" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full Conversation" ON "Conversation" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full Message" ON "Message" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full VehicleSubmissionRequest" ON "VehicleSubmissionRequest" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full Report" ON "Report" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full Review" ON "Review" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full ContactSettings" ON "ContactSettings" FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Service role full SiteSettings" ON "SiteSettings" FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ==============================================================================
-- 4. Initial Platform Seed
-- ==============================================================================
INSERT INTO "ContactSettings" (id, phone, whatsapp, viber, telegram, instagram, threads, email, address, "workingHours", "updatedAt")
VALUES (
  'default',
  '+380 99 491 42 88',
  'https://wa.me/380994914288',
  'viber://chat?number=%2B380994914288',
  'https://t.me/gotcarofficial',
  'https://www.instagram.com/gotcar.official',
  'https://www.threads.net/@gotcar.official',
  'gotcarofficial@gmail.com',
  '',
  'Пн-Сб: 09:00 - 20:00, Нд: 10:00 - 18:00',
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  phone = EXCLUDED.phone,
  email = EXCLUDED.email,
  telegram = EXCLUDED.telegram,
  instagram = EXCLUDED.instagram,
  threads = EXCLUDED.threads;

INSERT INTO "SiteSettings" (id, "heroTitle", "heroSubtitle", "usdToUahRate", "eurToUsdRate", "showViewsToPublic", "showLikesToPublic", "updatedAt")
VALUES (
  'default',
  'Знайди автомобіль своєї мрії',
  'Переглядай перевірені пропозиції та знаходь авто без зайвих складнощів.',
  41.5,
  1.08,
  false,
  false,
  NOW()
)
ON CONFLICT (id) DO NOTHING;
