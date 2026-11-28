-- Rename legacy Vietnamese query values in CMS-owned pillar links without touching other content.
UPDATE "PageSection" SET "content" = jsonb_set("content", '{href}', '"/projects?field=heritage"'::jsonb) WHERE "content"->>'href' = '/projects?linh-vuc=di-san';
UPDATE "PageSection" SET "content" = jsonb_set("content", '{href}', '"/projects?field=education"'::jsonb) WHERE "content"->>'href' = '/projects?linh-vuc=giao-duc';
UPDATE "PageSection" SET "content" = jsonb_set("content", '{href}', '"/projects?field=arts"'::jsonb) WHERE "content"->>'href' = '/projects?linh-vuc=nghe-thuat';
UPDATE "PageSection" SET "content" = jsonb_set("content", '{href}', '"/projects?field=environment"'::jsonb) WHERE "content"->>'href' = '/projects?linh-vuc=moi-truong';
UPDATE "PageSection" SET "content" = jsonb_set("content", '{href}', '"/projects?field=community"'::jsonb) WHERE "content"->>'href' = '/projects?linh-vuc=cong-dong';
