import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="h1">Not found</h1>
      <p className="text-muted">This page doesn&apos;t exist, or the link has changed.</p>
      <Link href="/" className="link">
        Go home
      </Link>
    </div>
  );
}
