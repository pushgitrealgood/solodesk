import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { GUIDES, guide } from "@/content/guides";

/** Each guide's link preview card (LinkedIn, Facebook, WhatsApp, X): the DeskPop mark, "Guide" and the guide's title. */
export const alt = "A DeskPop guide for UK sole traders";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const generateStaticParams = () => GUIDES.map((g) => ({ slug: g.slug }));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const g = guide((await params).slug);
  const icon = await readFile(join(process.cwd(), "src/app/icon.svg"));
  const iconSrc = `data:image/svg+xml;base64,${icon.toString("base64")}`;
  // Inter Bold (SIL Open Font License), so the card matches the bold type of the main share image
  const interBold = await readFile(join(process.cwd(), "src/assets/inter-bold.woff"));
  const title = g?.title ?? "Guides for UK sole traders";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 96px", background: "#f6f6f2", color: "#1c1c1c", fontFamily: "Inter" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={iconSrc} width={96} height={96} alt="" />
          <span style={{ fontSize: 56, fontWeight: 700, letterSpacing: -1 }}>DeskPop</span>
          <span style={{ marginLeft: 12, fontSize: 28, fontWeight: 600, color: "#e8590c", border: "3px solid #e8590c", borderRadius: 999, padding: "4px 20px" }}>Guide</span>
        </div>
        <div style={{ marginTop: 56, fontSize: title.length > 48 ? 58 : 66, fontWeight: 700, lineHeight: 1.15, letterSpacing: -1, maxWidth: 1000 }}>{title}</div>
        <div style={{ marginTop: 40, fontSize: 28, fontWeight: 700, color: "#7a7a74" }}>For UK sole traders and freelancers · deskpop.co.uk</div>
      </div>
    ),
    { ...size, fonts: [{ name: "Inter", data: interBold, weight: 700, style: "normal" }] },
  );
}
