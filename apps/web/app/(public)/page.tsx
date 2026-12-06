import type { Metadata } from 'next';
import { HomePage } from '@/client/sections/home/home-page';
import { getHome, getLayout } from '@/client/services/public-api';
import { absoluteUrl, cmsMetadata, jsonLd } from '@/client/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getHome();
  return cmsMetadata(page, '/');
}

export default async function Home() {
  const [data, layout] = await Promise.all([getHome(), getLayout()]);
  const { site } = layout;
  const logo = site.logoLight || site.logoDark;
  const contact = site.contact;
  const sameAs = (['website', 'fanpage', 'youtube', 'tiktok'] as const)
    .map((key) => contact[key])
    .filter((value): value is string => typeof value === 'string' && /^https?:\/\//.test(value));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          '@type': 'Organization',
          name: site.name,
          alternateName: site.shortName,
          slogan: site.slogan,
          url: absoluteUrl('/'),
          logo: logo ? absoluteUrl(logo) : undefined,
          ...(contact.email ? { email: contact.email } : {}),
          ...(sameAs.length ? { sameAs } : {}),
        })}
      />
      <HomePage data={data} />
    </>
  );
}
