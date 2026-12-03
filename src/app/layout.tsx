import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Analytics } from "@/components/Analytics";
import { ReferralCarry } from "@/components/ReferralCarry";

const SITE = process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ? process.env.NEXT_PUBLIC_SITE_URL : "https://deskpop.co.uk";
const DESCRIPTION =
  "Simple CRM, invoicing and tax for UK sole traders: a page per client, quotes clients accept online, design approvals, time tracking, and your Self Assessment figures as you go.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "DeskPop: clients, invoices and tax for UK sole traders", template: "%s · DeskPop" },
  description: DESCRIPTION,
  applicationName: "DeskPop",
  keywords: ["invoicing for sole traders", "sole trader app UK", "freelance CRM", "client portal", "Self Assessment", "small business invoicing", "design approvals", "time tracking"],
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "DeskPop", locale: "en_GB", url: "/", title: "DeskPop: clients, invoices and tax for UK sole traders", description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: "DeskPop", description: DESCRIPTION },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#e8590c" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className="h-full antialiased">
      <body className="min-h-full">
        {children}
        <Analytics />
        <ReferralCarry />
      </body>
    </html>
  );
}
