"use client";

import { useRef, useState, useTransition } from "react";
import { setLogo, storageAllowance } from "@/app/app/actions";
import { createClient } from "@/lib/supabase/client";
import { BusinessMark } from "./BusinessMark";

/** Settings: upload your logo (PNG, JPG, WebP or SVG, up to 2 MB). It shows in the app, on your client pages, invoices and quotes. */
export function LogoUpload({ userId, url, name }: { userId: string; url: string | null; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <BusinessMark url={url} name={name} size="lg" />
      <button type="button" className="btn-quiet" disabled={pending} onClick={() => input.current?.click()}>
        {pending ? "Uploading…" : url ? "Change logo" : "Upload a logo"}
      </button>
      {url && (
        <button type="button" className="btn-danger" disabled={pending} onClick={() => start(() => setLogo(null))}>
          Remove
        </button>
      )}
      {error && <span className="text-sm text-bad">{error}</span>}
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setError("");
          start(async () => {
            if (file.size > 2 * 1024 * 1024) return setError("Up to 2 MB, please");
            const { used, limit } = await storageAllowance();
            if (used + file.size > limit) return setError("Your plan's storage is full");
            const ext = (file.name.split(".").pop() ?? "png").toLowerCase().replace(/[^a-z]/g, "");
            const path = `${userId}/logo-${crypto.randomUUID()}.${ext}`;
            const supabase = createClient();
            const { error: upErr } = await supabase.storage.from("public").upload(path, file, { contentType: file.type });
            if (upErr) return setError(upErr.message);
            await setLogo(supabase.storage.from("public").getPublicUrl(path).data.publicUrl);
          });
        }}
      />
    </div>
  );
}
