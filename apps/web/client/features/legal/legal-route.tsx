import type { Metadata } from 'next';
import { CmsPageView } from '@/client/sections/page/cms-page';
import { getLayout, getPage } from '@/client/services/public-api';
import { cmsMetadata } from '@/client/lib/seo';

/** Builds the metadata + page pair for a legal CMS document (privacy, terms, rules). */
export function legalRoute(key: string, path: string) {
  return {
    async generateMetadata(): Promise<Metadata> {
      return cmsMetadata(await getPage(key), path);
    },
    async Page() {
      const [page, layout] = await Promise.all([getPage(key), getLayout()]);
      return (
        <CmsPageView
          page={page}
          registrationOpen={layout.settings.membership?.registrationOpen === true}
        />
      );
    },
  };
}
