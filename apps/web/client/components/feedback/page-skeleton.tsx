const shimmer =
  'block animate-[shimmer_1.6s_linear_infinite] rounded-lg bg-[linear-gradient(90deg,var(--color-brand-100)_0%,white_50%,var(--color-brand-100)_100%)] bg-size-[200%_100%]';

/** Bars on the dark hero: translucent white so they take on the green behind them. */
const shimmerDark =
  'block animate-[shimmer_1.6s_linear_infinite] rounded-lg bg-[linear-gradient(90deg,rgb(255_255_255/0.08)_0%,rgb(255_255_255/0.18)_50%,rgb(255_255_255/0.08)_100%)] bg-size-[200%_100%]';

/** Route-level loading placeholder mirroring the PageIntro + card grid composition. */
export function PageSkeleton() {
  return (
    <main aria-busy="true" aria-label="Đang tải nội dung">
      {/* Same background as PageIntro so the hero does not change colour when content lands. */}
      <div className="bg-[radial-gradient(circle_at_85%_15%,rgb(112_183_126/0.22),transparent_45%),linear-gradient(160deg,var(--color-brand-800),var(--color-brand-900))] pt-[calc(var(--header-offset)+2.5rem)] pb-12">
        <div className="shell grid gap-4">
          <span className={`${shimmerDark} h-4 w-36`} />
          <span
            className={`${shimmerDark} h-[clamp(2.5rem,2rem+3vw,4.5rem)] w-[min(48rem,100%)]`}
          />
          <span className={`${shimmerDark} h-4 w-[min(36rem,90%)]`} />
        </div>
      </div>
      <div className="shell grid gap-[clamp(1rem,0.6rem+1.4vw,2rem)] py-12 md:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <span key={item} className={`${shimmer} rounded-card aspect-4/5`} />
        ))}
      </div>
    </main>
  );
}
