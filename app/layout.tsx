import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { LiveMarketProvider } from "@/components/LiveMarketProvider";
import { CompareTray } from "@/components/CompareTray";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ASSETS } from "@/lib/assets";
import { SITE_URL } from "@/lib/site";
import { REVISION_FEED_PATH } from "./revisions.xml/feed";

const sans = localFont({
  src: "./fonts/mona-sans-latin-variable.woff2",
  weight: "200 900",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  title: {
    default: "Goldirham Insight — AI-era investment research",
    template: "%s · Goldirham Insight",
  },
  description:
    "Deep-dive research, 3-factor scores and source-labeled market or simulated data across AI utilities, mega stocks, semiconductors, ETFs and crypto.",
  keywords: [
    "investing",
    "AI stocks",
    "AI utilities",
    "ETF",
    "crypto",
    "research",
    "live charts",
  ],
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f5f6f7",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={sans.variable}>
      {/* Not metadata.alternates: every page sets its own alternates.canonical, which replaces the layout's alternates. */}
      <head><link rel="alternate" type="application/rss+xml" title="Goldirham Insight research revisions" href={REVISION_FEED_PATH} /></head>
      <body>
        <LiveMarketProvider>
          <a href="#main-content" className="skip-link">Skip to content</a>
          <Navbar assets={ASSETS.map(({ symbol, name }) => ({ symbol, name }))} />
          <main id="main-content">{children}</main>
          <Footer />
          <CompareTray />
        </LiveMarketProvider>
      </body>
    </html>
  );
}
