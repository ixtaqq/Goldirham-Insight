import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ASSETS, getAssetsByCategory } from "@/lib/assets";
import { CATEGORIES, getCategory } from "@/lib/categories";
import { toCardData } from "@/lib/card";
import type { CategorySlug } from "@/lib/types";
import { AssetList } from "@/components/AssetList";
import { CategoryModel } from "@/components/CategoryModel";
import Link from "next/link";

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({ slug: category.slug }));
}

export const dynamicParams = false;

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const params = await props.params;
  const category = getCategory(params.slug);
  if (!category) return { title: "Not found" };
  return { title: category.name, description: category.blurb, alternates: { canonical: `/category/${category.slug}` } };
}

const TIER_BLURB: Record<number, string> = {
  1: "Core holdings — the best blend of safety and structural growth.",
  2: "Higher upside, moderate safety — more reward, more to watch.",
  3: "High upside, high volatility — small, high-conviction positions only.",
};

export default async function CategoryPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const category = getCategory(params.slug);
  if (!category) notFound();
  const cards = getAssetsByCategory(params.slug as CategorySlug).map(toCardData);
  const tiers = Array.from(new Set(cards.map((card) => card.tier).filter((tier): tier is 1 | 2 | 3 => Boolean(tier)))).sort();
  const untiered = cards.filter((card) => !card.tier);
  const scored = cards.filter((card) => card.scores).length;

  return (
    <div className="container-x category-page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">{category.name}</span></nav>
      <header className="category-hero">
        <div>
          <h1 className="display">{category.name}</h1>
          <p>{category.blurb}</p>
          <p className="category-summary">{cards.length} assets, {scored} with editorial scores.</p>
        </div>
        <CategoryModel assets={ASSETS.map(toCardData)} category={category.slug} />
      </header>
      {tiers.map((tier) => (
        <section key={tier} className="tier-section" aria-labelledby={`tier-${tier}`}>
          <div className="tier-header"><h2 id={`tier-${tier}`}>Tier {tier}</h2><p>{TIER_BLURB[tier]}</p></div>
          <AssetList assets={cards.filter((card) => card.tier === tier)} />
        </section>
      ))}
      {untiered.length > 0 && (
        <section className="tier-section" aria-labelledby="untiered">
          <div className="tier-header"><h2 id="untiered">{tiers.length > 0 ? "More in" : "Assets in"} {category.name}</h2><p>Catalog entries awaiting research scores.</p></div>
          <AssetList assets={untiered} />
        </section>
      )}
    </div>
  );
}
