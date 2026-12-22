import type { Metadata } from "next";
import Link from "next/link";
import { SleeveSandbox } from "@/components/SleeveSandbox";
import { ASSETS } from "@/lib/assets";
import { MAX_SLEEVE_ASSETS, sleeveCatalog } from "@/lib/sleeve";

const DESCRIPTION = "Give scored assets hypothetical weights and see the weighted editorial scores, theme concentration, review status and risks. Not financial advice.";

export const metadata: Metadata = { title: "Sleeve sandbox", description: DESCRIPTION, alternates: { canonical: "/sleeve" } };

export default function SleevePage() {
  const { scored, unscored } = sleeveCatalog(ASSETS);
  return (
    <div className="container-x compare-page">
      <header className="compare-intro">
        <h1 className="display">Weigh a sleeve.</h1>
        <p>Give up to {MAX_SLEEVE_ASSETS} scored assets a hypothetical share of 100% and see what the editorial scores, themes and risks add up to.</p>
      </header>
      <p className="notice sleeve-disclosure"><strong>An educational sandbox, not financial advice.</strong> The weights are yours and hypothetical, and the scores are editorial opinions, not forecasts. Nothing here uses prices or returns, or models how assets move together, so a high weighted safety score does not mean a sleeve is diversified or safe.</p>
      <noscript><p className="notice">This sandbox needs JavaScript. The <Link href="/compare" className="text-link">comparison page</Link> works without it.</p></noscript>
      <SleeveSandbox assets={scored} unscored={unscored} />
    </div>
  );
}
