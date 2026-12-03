import Link from "next/link";

export const ACCOUNT_TABS = [
  { id: "business", label: "Business", href: "/app/settings" },
  { id: "invoicing", label: "Invoices & tax", href: "/app/settings?tab=invoicing" },
  { id: "connections", label: "Connections", href: "/app/settings?tab=connections" },
  { id: "menu", label: "Menu", href: "/app/settings?tab=menu" },
  { id: "plan", label: "Plan & billing", href: "/app/billing" },
  { id: "export", label: "Export", href: "/app/export" },
  { id: "invite", label: "Invite friends", href: "/app/invite" },
] as const;
export type AccountTab = (typeof ACCOUNT_TABS)[number]["id"];

/** "Account" heading and its tabs, shared by Settings, Plan & billing and Export. */
export function AccountTabs({ current }: { current: AccountTab }) {
  return (
    <div className="space-y-4">
      <h1 className="h1">Account</h1>
      <nav className="tabs" aria-label="Account">
        {ACCOUNT_TABS.map((t) => (
          <Link key={t.id} href={t.href} aria-current={t.id === current ? "page" : undefined}>
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
