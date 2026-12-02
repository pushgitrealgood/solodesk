import Link from "next/link";

/** The DeskPop mark: an orange tile with a lowercase "d" and a little "pop" burst. */
export function LogoMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`${className} shrink-0`} aria-hidden>
      <rect width="64" height="64" rx="15" fill="#e8590c" />
      <circle cx="27" cy="38" r="11" fill="none" stroke="#fff" strokeWidth="7" />
      <rect x="34.5" y="14" width="7" height="35" rx="3.5" fill="#fff" />
      <g stroke="#fff" strokeWidth="3.2" strokeLinecap="round">
        <path d="M47.5 15.5 L51.5 11.5" />
        <path d="M49.5 21 H55" />
        <path d="M43.5 10.5 V5.5" />
      </g>
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-semibold tracking-tight" aria-label="DeskPop home">
      <LogoMark />
      DeskPop
    </Link>
  );
}
