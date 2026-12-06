import type { Metadata } from 'next';
import { AboutView } from '@/client/sections/page/cms-page';
import { getPage } from '@/client/services/public-api';
import { cmsMetadata } from '@/client/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return cmsMetadata(await getPage('about'), '/about');
}

export default async function AboutPage() {
  const [page, home] = await Promise.all([getPage('about'), getPage('home')]);
  return <AboutView page={page} pillars={home.props.pillars.items} />;
}
