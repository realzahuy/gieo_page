UPDATE "NavigationItem" SET "href" = replace("href", 'nhu-cau=du-an', 'need=project');
UPDATE "PageSection"
  SET "content" = replace("content"::text, 'nhu-cau=du-an', 'need=project')::jsonb
  WHERE "content"::text LIKE '%nhu-cau=du-an%';
UPDATE "PageSection"
  SET "content" = replace("content"::text, 'du-an=', 'project=')::jsonb
  WHERE "content"::text LIKE '%du-an=%';
