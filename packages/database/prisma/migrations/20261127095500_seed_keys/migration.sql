-- AlterTable
ALTER TABLE "NavigationItem" ADD COLUMN     "key" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "PageSection" ADD COLUMN     "key" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "NavigationItem_key_locale_key" ON "NavigationItem"("key", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "PageSection_pageId_key_key" ON "PageSection"("pageId", "key");
