import type { Metadata } from 'next';
import { ContactView } from '@/client/features/contact/contact-view';
import { getLayout, getPage } from '@/client/services/public-api';
import { PageHero } from '@/client/sections/page/cms-page';
import { cmsMetadata } from '@/client/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return cmsMetadata(await getPage('contact'), '/contact');
}

export default async function ContactPage() {
  const [page, layout] = await Promise.all([getPage('contact'), getLayout()]);
  const { hero, form } = page.props;
  return (
    <main id="main-content">
      <PageHero hero={hero} />
      <ContactView
        title={form.title}
        successMessage={form.successMessage}
        contact={layout.site.contact}
      />
    </main>
  );
}
