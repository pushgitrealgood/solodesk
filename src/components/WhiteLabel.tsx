import { checkPortalDomainAction, checkSendDomainAction, removePortalDomainAction, removeSendDomainAction, startPortalDomainAction, startSendDomainAction } from "@/app/app/actions";
import type { Business } from "@/lib/types";
import { ConfirmSubmit, CopyButton, Submit } from "./ui";

const STATUS: Record<string, { label: string; tone: string }> = {
  pending: { label: "Waiting for your DNS records", tone: "bg-warn-soft text-warn" },
  certificate: { label: "Found, setting up the secure certificate", tone: "bg-warn-soft text-warn" },
  failed: { label: "Records not found or wrong", tone: "bg-bad-soft text-bad" },
  verified: { label: "On", tone: "bg-good-soft text-good" },
  active: { label: "On", tone: "bg-good-soft text-good" },
};

function Records({ rows, zone }: { rows: { type: string; name: string; value: string; priority?: number; status?: string }[]; zone: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="tbl text-xs">
        <thead>
          <tr>
            <th>Type</th>
            <th>Name (host)</th>
            <th>Value</th>
            <th>Priority</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="font-medium">{r.type}</td>
              <td className="font-mono">{r.name}</td>
              <td className="max-w-64 font-mono break-all">{r.value}</td>
              <td>{r.priority ?? ""}</td>
              <td className="whitespace-nowrap">
                <CopyButton text={r.value}>Copy</CopyButton>
                {r.status === "verified" && <span className="ml-2 text-good">✓</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-xs text-muted">Add these at your domain provider for {zone} (GoDaddy, Cloudflare, Namecheap…). We check every day and the moment you click Check now.</p>
    </div>
  );
}

/** Account → Connections: your own sending address and client-page address (Pro). */
export function WhiteLabel({ b, ready, allowed, portalTarget }: { b: Business | null; ready: boolean; allowed: boolean; portalTarget: string }) {
  if (!allowed) return <p className="text-sm text-muted">On Pro: send from your own email address (e.g. invoices@yourdomain) and give clients pages on your own web address (e.g. clients.yourdomain.co.uk).</p>;
  if (!ready) return <p className="text-sm text-muted">Coming very soon.</p>;
  const send = b?.send_domain ? STATUS[b.send_domain_status] : null;
  const portal = b?.portal_domain ? STATUS[b.portal_domain_status] : null;
  const root = (h: string) => h.split(".").slice(-2).join(".");
  return (
    <div className="space-y-6 text-sm">
      <div className="space-y-2">
        <p className="font-medium">Your own email address</p>
        {!b?.send_domain ? (
          <form action={startSendDomainAction} className="flex flex-wrap items-end gap-2">
            <label>
              <span className="label">Send as</span>
              <input name="from" defaultValue="invoices" className="input w-32" aria-label="Name before the @" />
            </label>
            <span className="pb-2">@</span>
            <label className="min-w-48 flex-1">
              <span className="label">Your domain</span>
              <input
                name="domain"
                required
                pattern="\s*([a-zA-Z0-9\-]+\.)+[a-zA-Z]{2,}\s*"
                title="A domain like beckymoss.design, without https:// or a slash"
                placeholder="beckymoss.design"
                className="input"
              />
            </label>
            <Submit className="btn">Set up</Submit>
          </form>
        ) : (
          <>
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-mono">
                {b.send_from}@{b.send_domain}
              </span>
              {send && <span className={`pill ${send.tone}`}>{send.label}</span>}
            </p>
            {b.send_domain_status !== "verified" && <Records rows={b.send_domain_records ?? []} zone={root(b.send_domain)} />}
            <div className="flex gap-2">
              {b.send_domain_status !== "verified" && (
                <form action={checkSendDomainAction}>
                  <Submit className="btn-quiet py-1">Check now</Submit>
                </form>
              )}
              <form action={removeSendDomainAction}>
                <ConfirmSubmit className="btn-danger py-1 text-xs" message="Stop sending from your own address?">
                  Remove
                </ConfirmSubmit>
              </form>
            </div>
          </>
        )}
      </div>

      <div className="space-y-2 border-t border-line pt-4">
        <p className="font-medium">Your own web address for client pages</p>
        <p className="text-xs text-muted">
          The link your clients open: client pages, invoices and quotes live at an address like clients.yourbusiness.co.uk instead of deskpop.co.uk.
        </p>
        {!b?.portal_domain ? (
          <form action={startPortalDomainAction} className="flex flex-wrap items-end gap-2">
            <label className="min-w-48 flex-1">
              <span className="label">Web address</span>
              <input
                name="host"
                required
                pattern="\s*([a-zA-Z0-9\-]+\.){2,}[a-zA-Z]{2,}\s*"
                title="An address like clients.beckymoss.design, without https:// or a slash"
                placeholder="clients.beckymoss.design"
                className="input"
              />
            </label>
            <Submit className="btn">Set up</Submit>
          </form>
        ) : (
          <>
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-mono">{b.portal_domain}</span>
              {portal && <span className={`pill ${portal.tone}`}>{portal.label}</span>}
            </p>
            {b.portal_domain_status !== "active" && <Records rows={[{ type: "CNAME", name: b.portal_domain.split(".")[0], value: portalTarget }]} zone={root(b.portal_domain)} />}
            <div className="flex gap-2">
              {b.portal_domain_status !== "active" && (
                <form action={checkPortalDomainAction}>
                  <Submit className="btn-quiet py-1">Check now</Submit>
                </form>
              )}
              <form action={removePortalDomainAction}>
                <ConfirmSubmit className="btn-danger py-1 text-xs" message="Stop using your own web address for client pages?">
                  Remove
                </ConfirmSubmit>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
