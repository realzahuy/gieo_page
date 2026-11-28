import { cn } from '@gieo/ui';

/**
 * GIEO signature ornament: a generative interpretation of the concentric bands of a
 * Đông Sơn bronze drum face — a radiant star surrounded by rings of ticks and dots.
 * Built from geometry (not traced artwork), drawn with `currentColor`, and animated
 * with slow counter-rotating rings that stop under reduced-motion preferences.
 */

const TAU = Math.PI * 2;
const round = (value: number) => Math.round(value * 100) / 100;

function polar(radius: number, angle: number) {
  return [round(Math.cos(angle) * radius), round(Math.sin(angle) * radius)] as const;
}

function starPoints(rays: number, outer: number, inner: number) {
  return Array.from({ length: rays * 2 }, (_, index) => {
    const [x, y] = polar(index % 2 ? inner : outer, (index / (rays * 2)) * TAU - Math.PI / 2);
    return `${x},${y}`;
  }).join(' ');
}

function ticks(count: number, from: number, to: number) {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * TAU;
    const [x1, y1] = polar(from, angle);
    const [x2, y2] = polar(to, angle);
    return `M${x1} ${y1}L${x2} ${y2}`;
  }).join('');
}

function chevrons(count: number, from: number, to: number) {
  const half = TAU / count / 2.6;
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * TAU;
    const [ax, ay] = polar(from, angle - half);
    const [bx, by] = polar(to, angle);
    const [cx, cy] = polar(from, angle + half);
    return `M${ax} ${ay}L${bx} ${by}L${cx} ${cy}`;
  }).join('');
}

function dots(count: number, radius: number) {
  return Array.from({ length: count }, (_, index) => polar(radius, (index / count) * TAU));
}

const geometry = {
  star: starPoints(14, 24, 9),
  innerTicks: ticks(56, 30, 36),
  chevronBand: chevrons(40, 58, 66),
  outerTicks: ticks(120, 84, 90),
  dotsBand: dots(36, 47),
};

const ring = 'origin-center [transform-box:view-box]';

export function DrumPattern({
  className,
  animated = true,
  title,
}: {
  className?: string | undefined;
  animated?: boolean | undefined;
  title?: string | undefined;
}) {
  return (
    <svg
      viewBox="-100 -100 200 200"
      className={cn('block h-auto w-full overflow-visible', className)}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      fill="none"
      stroke="currentColor"
      strokeWidth="0.6"
    >
      <g
        className={cn(
          ring,
          animated &&
            'motion-safe:animate-[breathe_9s_cubic-bezier(0.65,0,0.35,1)_infinite_alternate]',
        )}
      >
        <polygon points={geometry.star} fill="currentColor" stroke="none" opacity="0.9" />
        <circle r="27" />
      </g>
      <g className={cn(ring, animated && 'motion-safe:animate-[turn_140s_linear_infinite]')}>
        <path d={geometry.innerTicks} />
        <circle r="39" />
        <circle r="42" />
        {geometry.dotsBand.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="currentColor" stroke="none" />
        ))}
        <circle r="52" />
      </g>
      <g
        className={cn(ring, animated && 'motion-safe:animate-[turn_200s_linear_infinite_reverse]')}
      >
        <circle r="55" />
        <path d={geometry.chevronBand} />
        <circle r="69" />
        <circle r="72" strokeDasharray="0.8 2.6" />
      </g>
      <g className={cn(ring, animated && 'motion-safe:animate-[turn_260s_linear_infinite]')}>
        <circle r="80" />
        <path d={geometry.outerTicks} />
        <circle r="94" />
        <circle r="98" opacity="0.6" />
      </g>
    </svg>
  );
}
