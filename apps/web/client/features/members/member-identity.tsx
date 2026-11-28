import Image from 'next/image';
import type { MemberDetail } from '@/client/types/content';
import { memberInitials } from '@/client/components/cards/member-card';
import { DrumPattern } from '@/client/components/media/drum-pattern';
import { formatDate } from '@/lib/format';

/** Public identity card echoing the GIEO membership card: portrait, code and public facts. */
export function MemberIdentity({ member }: { member: MemberDetail }) {
  const facts = [
    ['Chuyên môn', member.expertise ?? 'Chưa cập nhật'],
    ['Địa phương', member.province ?? 'Không công khai'],
    ['Tham gia', formatDate(member.joinedAt)],
  ] as const;
  return (
    <div
      className="rounded-panel bg-brand-900/70 text-frost relative isolate grid justify-items-start gap-4 overflow-hidden border border-white/15 p-[clamp(1.5rem,1rem+2vw,2.5rem)] backdrop-blur-sm"
      data-animate="fade"
    >
      <DrumPattern className="text-gold/20 absolute -top-20 -right-20 -z-10 w-64" />
      <div className="border-gold bg-brand-900 relative grid aspect-square w-[clamp(6rem,5rem+4vw,9rem)] place-items-center overflow-hidden rounded-full border-3 text-[2.5rem] font-bold">
        {member.avatarUrl ? (
          <Image
            src={member.avatarUrl}
            alt={member.user.fullName}
            fill
            sizes="12rem"
            className="object-cover"
            unoptimized={!member.avatarUrl.startsWith('/')}
          />
        ) : (
          <span aria-hidden="true">{memberInitials(member.user.fullName)}</span>
        )}
      </div>
      <p className="text-small text-gold font-semibold tracking-[0.08em]">{member.memberCode}</p>
      <dl className="grid w-full">
        {facts.map(([label, value]) => (
          <div key={label} className="border-t border-white/15 py-3">
            <dt className="text-micro text-frost/75">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
