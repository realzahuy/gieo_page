/**
 * Thin reading-progress bar driven entirely by CSS scroll timelines (no JavaScript).
 * Browsers without `animation-timeline` simply don't show it.
 */
export function ReadingProgress() {
  return (
    <div
      className="scroll-progress from-brand-400 to-brand-600 fixed inset-x-0 top-0 z-[51] h-[3px] bg-linear-to-r"
      aria-hidden="true"
    />
  );
}
