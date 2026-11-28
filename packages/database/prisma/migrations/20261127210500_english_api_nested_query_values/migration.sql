UPDATE "PageSection" SET "content" = jsonb_set("content", '{items,0,href}', '"/projects?field=heritage"'::jsonb) WHERE "content"->'items'->0->>'href' = '/projects?linh-vuc=di-san';
UPDATE "PageSection" SET "content" = jsonb_set("content", '{items,1,href}', '"/projects?field=education"'::jsonb) WHERE "content"->'items'->1->>'href' = '/projects?linh-vuc=giao-duc';
UPDATE "PageSection" SET "content" = jsonb_set("content", '{items,2,href}', '"/projects?field=arts"'::jsonb) WHERE "content"->'items'->2->>'href' = '/projects?linh-vuc=nghe-thuat';
UPDATE "PageSection" SET "content" = jsonb_set("content", '{items,3,href}', '"/projects?field=environment"'::jsonb) WHERE "content"->'items'->3->>'href' = '/projects?linh-vuc=moi-truong';
UPDATE "PageSection" SET "content" = jsonb_set("content", '{items,4,href}', '"/projects?field=community"'::jsonb) WHERE "content"->'items'->4->>'href' = '/projects?linh-vuc=cong-dong';
