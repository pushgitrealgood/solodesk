import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-semibold">
      <span className="grid size-6 place-items-center rounded bg-brand text-xs font-semibold text-white">D</span>
      DeskPop
    </Link>
  );
}
