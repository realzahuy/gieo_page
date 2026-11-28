import type { Metadata } from 'next';
import { PageIntro } from '@/client/components/layout/page-intro';
import { ContactView } from '@/client/features/contact/contact-view';
import { getLayout, getPage } from '@/client/services/public-api';
import { sentenceCase } from '@/client/lib/text';
import { cmsMetadata } from '@/client/lib/seo';
import type { SearchParams } from '@/lib/query';

export async function generateMetadata(): Promise<Metadata> {
  return cmsMetadata(await getPage('contact'), '/contact');
}

export default async function ContactPage({ searchParams }: { searchParams: SearchParams }) {
  const [values, page, layout] = await Promise.all([searchParams, getPage('contact'), getLayout()]);
  const hero = page.sections.find((section) => section.type === 'page-hero');
  const form = page.sections.find((section) => section.type === 'contact');
  return (
    <main id="main-content">
      <PageIntro
        eyebrow={hero?.eyebrow}
        title={hero?.title ?? page.title}
        lead={hero?.content.body ?? page.description}
        breadcrumb={[{ label: hero?.eyebrow ? sentenceCase(hero.eyebrow) : page.title }]}
      />
      <ContactView
        title={form?.title ?? 'Gửi nhu cầu kết nối'}
        needs={form?.content.needs ?? []}
        successMessage={form?.content.successMessage ?? 'GIEO đã tiếp nhận thông tin của bạn.'}
        initialNeed={values.need === 'project' ? 'Đồng hành dự án' : undefined}
        contact={layout.settings.contact ?? {}}
        privacyHref={
          layout.publishedPaths.includes('/privacy-policy') ? '/privacy-policy' : undefined
        }
      />
    </main>
  );
}
