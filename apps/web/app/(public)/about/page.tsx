import type { Metadata } from 'next';
import { CmsPageView } from '@/client/sections/page/cms-page';
import { getLayout, getPage } from '@/client/services/public-api';
import { cmsMetadata } from '@/client/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return cmsMetadata(await getPage('about'), '/about');
}

export default async function AboutPage() {
  const [page, layout] = await Promise.all([getPage('about'), getLayout()]);
  return (
    <CmsPageView
      page={page}
      registrationOpen={layout.settings.membership?.registrationOpen === true}
    />
  );
}
