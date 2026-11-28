CREATE TEMP TABLE route_map(old_path text PRIMARY KEY, new_path text NOT NULL);
INSERT INTO route_map VALUES
('/gioi-thieu','/about'),
('/du-an','/projects'),
('/thanh-vien','/members'),
('/tin-tuc','/news'),
('/su-kien','/events'),
('/lien-he','/contact'),
('/tim-kiem','/search'),
('/dang-nhap','/login'),
('/dang-ky','/register'),
('/quen-mat-khau','/forgot-password'),
('/xac-thuc-email','/verify-email'),
('/xac-thuc/chung-nhan','/verify/certificate'),
('/xac-thuc/the-thanh-vien','/verify/member-card'),
('/xac-thuc','/verify'),
('/chinh-sach-bao-mat','/privacy-policy'),
('/dieu-khoan','/terms'),
('/quy-che','/rules'),
('/portal/ho-so','/portal/profile'),
('/portal/the-thanh-vien','/portal/member-card'),
('/portal/du-an','/portal/projects'),
('/portal/su-kien','/portal/events'),
('/portal/dong-gop','/portal/contributions'),
('/portal/gio-cong-dong','/portal/community-hours'),
('/portal/chung-nhan','/portal/certificates'),
('/portal/thu-vien','/portal/library'),
('/portal/thong-bao','/portal/notifications'),
('/portal/mang-luoi','/portal/network'),
('/portal/sang-kien','/portal/ideas'),
('/portal/bao-mat','/portal/security'),
('/admin/thanh-vien','/admin/members'),
('/admin/du-an','/admin/projects'),
('/admin/su-kien','/admin/events'),
('/admin/tin-tuc','/admin/news'),
('/admin/mang-luoi','/admin/network'),
('/admin/doi-tac','/admin/partners'),
('/admin/dong-gop','/admin/contributions'),
('/admin/chung-nhan','/admin/certificates'),
('/admin/thu-vien','/admin/library'),
('/admin/lien-he','/admin/contact'),
('/admin/bao-cao','/admin/reports'),
('/admin/phan-quyen','/admin/access'),
('/admin/nhat-ky','/admin/audit'),
('/admin/cai-dat','/admin/settings');

UPDATE "Page" SET "slug" = CASE "key"
  WHEN 'about' THEN 'about'
  WHEN 'projects' THEN 'projects'
  WHEN 'members' THEN 'members'
  WHEN 'news' THEN 'news'
  WHEN 'events' THEN 'events'
  WHEN 'contact' THEN 'contact'
  WHEN 'privacy' THEN 'privacy-policy'
  WHEN 'terms' THEN 'terms'
  WHEN 'rules' THEN 'rules'
  ELSE "slug"
END
WHERE "key" IN ('about','projects','members','news','events','contact','privacy','terms','rules');

DO $$
DECLARE route record;
BEGIN
  FOR route IN SELECT old_path, new_path FROM route_map LOOP
    UPDATE "NavigationItem"
      SET "href" = regexp_replace("href", '^' || route.old_path, route.new_path);
    UPDATE "PageSection"
      SET "content" = replace("content"::text, route.old_path, route.new_path)::jsonb,
          "ctaHref" = regexp_replace("ctaHref", '^' || route.old_path, route.new_path)
      WHERE "ctaHref" IS NOT NULL OR "content"::text LIKE '%' || route.old_path || '%';
    UPDATE "Notification"
      SET "href" = regexp_replace("href", '^' || route.old_path, route.new_path)
      WHERE "href" IS NOT NULL;
    UPDATE "SeoRedirect"
      SET "fromPath" = regexp_replace("fromPath", '^' || route.old_path, route.new_path),
          "toPath" = regexp_replace("toPath", '^' || route.old_path, route.new_path);
  END LOOP;
END $$;
