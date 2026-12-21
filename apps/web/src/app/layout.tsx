import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import Header from "@/components/Header";
import { origin, repo } from "@/lib/site";
import Link from "next/link";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
});

const title = "OpenFeeLedger — Marketplace Fee & Margin Calculator";
const description =
  "Open-source US marketplace fee dataset and profit calculator for Amazon, Walmart, TikTok Shop, eBay, Etsy, and Shopify. Compare official selling fees, keep unknown costs unknown, and query the same tables from an MCP server.";

export const metadata: Metadata = {
  metadataBase: origin ? new URL(origin) : undefined,
  title,
  description,
  applicationName: "OpenFeeLedger",
  keywords: [
    "marketplace fees",
    "Amazon referral fee",
    "eBay final value fee",
    "Etsy fees",
    "Shopify payments",
    "Walmart marketplace",
    "TikTok Shop commission",
    "seller profit calculator",
    "MCP",
  ],
  authors: [{ name: "Ryan Dacus" }],
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title,
    description,
    type: "website",
    locale: "en_US",
    siteName: "OpenFeeLedger",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans bg-slate-50 text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-950">
        <Header />
        <main className="wrap">{children}</main>
        <footer className="wrap">
          <span>OpenFeeLedger · US estimates in USD</span>
          <div>
            <Link href="/sources">Methodology</Link>
            <a href={repo + "/blob/main/LICENSE"}>Apache 2.0</a>
            <a href="https://marketplacebeta.com/fees">MarketplaceBeta</a>
          </div>
        </footer>
      </body>
    </html>
  );
}
