/** Your logo, or the first letter of your business name in a coloured square. */
export function BusinessMark({ url, name, size = "sm" }: { url: string | null | undefined; name: string; size?: "sm" | "md" | "lg" }) {
  const box = { sm: "size-6 text-xs", md: "size-9 text-sm", lg: "size-14 text-xl" }[size];
  if (url)
    // eslint-disable-next-line @next/next/no-img-element -- a user-uploaded image from storage
    return <img src={url} alt={name ? `${name} logo` : "Logo"} className={`${box} shrink-0 rounded object-contain`} />;
  return <span className={`${box} grid shrink-0 place-items-center rounded bg-brand font-semibold text-white`}>{(name || "?").trim().charAt(0).toUpperCase()}</span>;
}
