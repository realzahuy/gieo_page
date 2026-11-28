import type { Metadata } from 'next';
import { HomePage } from '@/client/sections/home/home-page';
import type { JourneyStep } from '@/client/sections/shared/journey-timeline';
import { findPage, getHome, getLayout } from '@/client/services/public-api';
import { absoluteUrl, cmsMetadata, jsonLd } from '@/client/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await getHome();
  return cmsMetadata(page, '/');
}

export default async function Home() {
  const [data, about, layout] = await Promise.all([getHome(), findPage('about'), getLayout()]);
  // The roadmap lives on the About page in the CMS; the homepage journey reuses it.
  const journey: JourneyStep[] =
    about?.sections.find((section) => section.type === 'timeline')?.content.items ?? [];
  const site = layout.settings.site ?? {};
  const contact = layout.settings.contact ?? {};
  const sameAs = ['website', 'fanpage', 'youtube', 'tiktok']
    .map((key) => contact[key])
    .filter((value): value is string => typeof value === 'string' && /^https?:\/\//.test(value));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          '@type': 'Organization',
          name: site.name ?? 'GIEO',
          alternateName: site.shortName ?? 'GIEO',
          slogan: site.slogan,
          url: absoluteUrl('/'),
          logo: absoluteUrl('/images/gieo-logo.png'),
          ...(contact.email ? { email: contact.email } : {}),
          ...(sameAs.length ? { sameAs } : {}),
        })}
      />
      <HomePage
        data={data}
        journey={journey}
        registrationOpen={layout.settings.membership?.registrationOpen === true}
      />
    </>
  );
}
