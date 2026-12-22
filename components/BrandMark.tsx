/** One tower standing on its plot, drawn from the same parts as the scale model. */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M2 29 20 20 38 29 20 38Z" fill="var(--slab-edge)" />
      <path d="M11 28.5 20 33V13L11 8.5Z" fill="var(--brass-left)" />
      <path d="M29 28.5 20 33V13L29 8.5Z" fill="var(--brass-right)" />
      <path d="M11 8.5 20 4 29 8.5 20 13Z" fill="var(--brass-top)" />
    </svg>
  );
}
