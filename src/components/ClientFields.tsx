import type { Client } from "@/lib/types";

export function ClientFields({ client, compact }: { client?: Client; compact?: boolean }) {
  return (
    <div className={`grid gap-3 ${compact ? "[&>*]:col-span-1" : "sm:grid-cols-2"}`}>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="name">
          Client or business name
        </label>
        <input id="name" name="name" required className="input" defaultValue={client?.name} placeholder="e.g. Bloom Florists" />
      </div>
      <div>
        <label className="label" htmlFor="contact_name">
          Contact
        </label>
        <input id="contact_name" name="contact_name" className="input" defaultValue={client?.contact_name} placeholder="Who you talk to" />
      </div>
      <div>
        <label className="label" htmlFor="status">
          Status
        </label>
        <select id="status" name="status" className="input" defaultValue={client?.status ?? "active"}>
          <option value="lead">Lead (not working together yet)</option>
          <option value="active">Active</option>
          <option value="past">Past</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input id="email" name="email" type="email" className="input" defaultValue={client?.email} />
      </div>
      <div>
        <label className="label" htmlFor="phone">
          Phone
        </label>
        <input id="phone" name="phone" className="input" defaultValue={client?.phone} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="address">
          Billing address
        </label>
        <textarea id="address" name="address" rows={2} className="input" defaultValue={client?.address} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="notes">
          Notes
        </label>
        <textarea id="notes" name="notes" rows={3} className="input" defaultValue={client?.notes} placeholder="Anything worth remembering: how they found you, preferences, birthdays…" />
      </div>
    </div>
  );
}
