import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Header from "@/components/Header";
import { origin, repo } from "@/lib/site";
import Link from "next/link";
import "./globals.css";
import "./comparison.css";
import "./analyzer-and-reference.css";
import "./responsive.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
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
    <html lang="en" className={`${geist.variable} ${geistMono.variable}`}>
      <body className="font-sans antialiased">
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header />
        <main id="main" className="wrap">
          {children}
        </main>
        <footer className="wrap">
          <span>OpenFeeLedger · Open Commerce Intelligence</span>
          <div>
            <Link href="/sources">Methodology</Link>
            <Link href="/guides/jewelry-seller-fees-2026">Jewelry fees</Link>
            <Link href="/compare/amazon-vs-tiktok-shop-25">Amazon vs TikTok</Link>
            <Link href="/compare/amazon-vs-tiktok-shop-25-2027">Amazon vs TikTok 2027</Link>
            <Link href="/compare/ebay-vs-etsy-40">eBay vs Etsy</Link>
            <Link href="/changelog">Changelog</Link>
            <a href={repo + "/blob/main/LICENSE"}>Apache 2.0</a>
            <a href="https://marketplacebeta.com">MarketplaceBeta</a>
            <a href="https://openmakerledger.apps.grok.bot">OpenMakerLedger</a>
          </div>
        </footer>
      </body>
    </html>
  );
}
