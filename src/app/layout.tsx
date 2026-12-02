import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "DeskPop", template: "%s · DeskPop" },
  description: "Clients, projects, invoices and your tax in one place. Made for sole traders.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
