import type { CSSProperties } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Section } from '@/client/components/layout/section';
import { DrumPattern } from '@/client/components/media/drum-pattern';
import { Eyebrow } from '@/client/components/ui/eyebrow';
import { ContactForm } from './contact-form';

const channels = [
  { key: 'email', label: 'Email', icon: Mail },
  { key: 'hotline', label: 'Điện thoại', icon: Phone },
  { key: 'address', label: 'Địa chỉ', icon: MapPin },
] as const;

const audiences = [
  'Tổ chức & doanh nghiệp',
  'Trường học',
  'Chuyên gia & nghệ nhân',
  'Báo chí',
  'Cá nhân & tình nguyện viên',
];

/** Two-column contact composition: invitation + confirmed channels beside the form. */
export function ContactView({
  title,
  needs,
  successMessage,
  initialNeed,
  contact,
  privacyHref,
}: {
  title: string;
  needs: string[];
  successMessage: string;
  initialNeed?: string | undefined;
  contact: Record<string, string | null | undefined>;
  privacyHref?: string | undefined;
}) {
  const confirmed = channels.filter(({ key }) => typeof contact[key] === 'string' && contact[key]);
  return (
    <Section tone="paper" spacing="tight">
      <div className="shell grid gap-[clamp(1rem,0.6rem+1.4vw,2rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        <aside
          className="tone-dark rounded-panel bg-brand-800 text-frost relative isolate grid content-start gap-5 overflow-hidden p-[clamp(1.75rem,1rem+3vw,3.5rem)] lg:sticky lg:top-[calc(var(--header-offset)+1rem)]"
          data-reveal
        >
          <DrumPattern className="text-gold/20 absolute -right-32 -bottom-32 -z-10 w-88" />
          <Eyebrow>Kết nối</Eyebrow>
          <p className="text-[clamp(1.375rem,1.1rem+1.1vw,2rem)] leading-[1.35] font-semibold tracking-[-0.015em]">
            Mỗi kết nối là một cơ hội để những giá trị tốt đẹp được{' '}
            <em className="text-gold not-italic">gieo</em> và lan tỏa.
          </p>
          <ul className="flex flex-wrap gap-2" aria-label="GIEO đón nhận kết nối từ">
            {audiences.map((item) => (
              <li key={item} className="text-micro rounded-full border border-white/20 px-3 py-1.5">
                {item}
              </li>
            ))}
          </ul>
          {confirmed.length ? (
            <dl className="grid gap-3">
              {confirmed.map(({ key, label, icon: Icon }) => (
                <div key={key}>
                  <dt className="text-micro text-frost/75 flex items-center gap-2">
                    <Icon size={16} aria-hidden="true" />
                    {label}
                  </dt>
                  <dd className="font-medium">
                    {key === 'email' ? (
                      <a
                        href={`mailto:${contact[key]}`}
                        className="underline underline-offset-[0.2em]"
                      >
                        {contact[key]}
                      </a>
                    ) : (
                      contact[key]
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-small text-frost/75 border-t border-white/15 pt-4">
              Địa chỉ văn phòng, hotline và email chính thức sẽ được công bố sau khi xác nhận. Biểu
              mẫu bên cạnh là kênh tiếp nhận chính thức hiện tại.
            </p>
          )}
        </aside>

        <div
          className="rounded-panel border-line grid gap-4 border bg-white p-[clamp(1.5rem,1rem+3vw,3.5rem)]"
          data-reveal
          style={{ '--i': 1 } as CSSProperties}
        >
          <h2 className="text-h3">{title}</h2>
          <p className="text-ink-muted mb-3">
            Hãy chia sẻ điều bạn quan tâm — GIEO sẽ chuyển lời tới bộ phận phù hợp.
          </p>
          <ContactForm
            needs={needs}
            successMessage={successMessage}
            initialNeed={initialNeed}
            privacyHref={privacyHref}
          />
        </div>
      </div>
    </Section>
  );
}
