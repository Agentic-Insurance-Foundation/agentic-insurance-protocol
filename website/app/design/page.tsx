import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ProtectionStudy } from "@/components/design/protection-study";
import { LaunchPartners } from "@/components/design/launch-partners";
import { CountryGlobe } from "@/components/design/country-globe";
import { IllustrationSurface } from "@/components/design/illustration-surface";
import { VideoStudies } from "@/components/design/video-studies";
import { button } from "@/components/design/button";
import { JOIN_HREF, SPEC_HREF } from "@/lib/site";
import { BrandMark } from "@/components/design/brand-mark";
import { readRepoFile } from "@/lib/repo-files";

export const metadata: Metadata = {
  title: "Brand & tokens",
  description: "The colours, typography and brand assets of Agentic Insurance Protocol.",
  alternates: { canonical: "/design" },
  robots: { index: false, follow: false },
};
const css = readRepoFile("website/app/design/reference-tokens.css");
const tokens = Object.fromEntries([...css.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2]?.trim()]));
function token(name: string): string {
  const value = tokens[name];
  if (!value) throw new Error(`Missing design token: ${name}`);
  return value;
}
const palette = ["canvas", "surface", "line", "ink-muted", "ink", "accent"];
const otherColours = Object.entries(tokens).filter(([name, value]) => value?.startsWith("#") && !palette.includes(name));
const spaces = Object.keys(tokens).filter((name) => name.startsWith("space-"));
const radii = ["radius-sm", "radius-md", "radius-lg", "radius-full"];
const theme = css;
const typeStyles = [
  { name: "h1", token: "display", className: "text-display font-medium", sample: "An open protocol" },
  { name: "h2", token: "title-1", className: "text-title-1 font-medium", sample: "Clear responsibilities" },
  { name: "h3", token: "title-2", className: "text-title-2 font-medium", sample: "The building blocks" },
  { name: "h4", token: "title-3", className: "text-title-3 font-medium", sample: "The registry" },
  { name: "body", token: "16", className: "text-16", sample: "People stay in control of their insurance." },
  { name: "subtext", token: "16", className: "text-16 text-ink-muted", sample: "A first version, shaped together." },
  { name: "label", token: "label", className: "text-label font-medium", sample: "Launch partners" },
  { name: "code", token: "13", className: "font-mono text-13", sample: "verify_licence" },
];
function typeValue(name: string): string {
  const value = theme.match(new RegExp(`--text-${name}:\\s*([^;]+);`))?.[1];
  if (!value) throw new Error(`Missing type token: ${name}`);
  return value.trim().replace("px", "");
}
const assets = [
  { name: "Brand mark", file: "/design/aip-chestnut-transparent.png", size: "256 × 256 · transparent png", width: 256, height: 256 },
  { name: "Favicon", file: "/design/aip-favicon.png", size: "64 × 64 · transparent png", width: 64, height: 64 },
  { name: "Share image", file: "/design/share.png", size: "1200 × 630 · png", width: 1200, height: 630 },
];

export default function Design() {
  return (
    <div data-brand-sheet className="mx-auto grid max-w-measure gap-8 px-6 py-12">
      <header className="flex items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <BrandMark size={40} />
          <h1 className="text-title-2">Brand & tokens</h1>
        </div>
        <Link href="/" className="shrink-0 text-14 text-ink-subtle">Back to site</Link>
      </header>

      <section aria-labelledby="colours-title">
        <h2 id="colours-title" className="mb-4 text-title-4">Colours</h2>
        <ul className="grid grid-cols-6 gap-3 max-sm:grid-cols-3">
          {palette.map((name) => (
            <li key={name} className="min-w-0">
              <div aria-hidden="true" className="mb-2 h-14 rounded-md" style={{ backgroundColor: `var(--${name})`, boxShadow: "var(--shadow-swatch)" }} />
              <p className="font-mono text-12">{name}</p>
              <p className="font-mono text-12 text-ink-subtle">{token(name)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-3 max-sm:grid-cols-1">
          {otherColours.map(([name, value]) => (
            <div key={name} className="flex items-center gap-2 text-ink-subtle">
              <span aria-hidden="true" className="size-4 shrink-0 rounded-sm" style={{ backgroundColor: `var(--${name})`, boxShadow: "var(--shadow-swatch)" }} />
              <dt className="font-mono text-12">{name}</dt>
              <dd className="ml-auto font-mono text-12">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="type-title">
        <h2 id="type-title" className="mb-4 text-title-4">Typography</h2>
        <div className="grid grid-cols-2 gap-6 max-sm:grid-cols-1">
          <div>
            <p className="text-title-2">Ronzino <em className="font-normal text-accent">Aa</em></p>
            <p className="mt-1 text-13 text-ink-subtle">Text & headings · 400 / 500 / 700</p>
          </div>
          <div>
            <p className="font-mono text-title-2">Plex Mono</p>
            <p className="mt-1 text-13 text-ink-subtle">Code · 400 / 500</p>
          </div>
        </div>
        <p className="mt-4 text-13 text-ink-subtle">Local woff2 files. Sentence case. Normal letter spacing.</p>
        <dl className="mt-8 grid gap-5">
          {typeStyles.map((type) => (
            <div key={type.name} className="grid grid-cols-[96px_minmax(0,1fr)] items-baseline gap-6 max-sm:grid-cols-1 max-sm:gap-1">
              <dt className="font-mono text-12 text-ink-subtle">{type.name}<span className="block">{typeValue(type.token)} / {typeValue(`${type.token}--line-height`)}</span></dt>
              <dd className={type.className}>{type.sample}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid grid-cols-[3fr_2fr] gap-6 max-sm:grid-cols-1">
        <section aria-labelledby="spacing-title">
          <h2 id="spacing-title" className="mb-3 text-title-4">Spacing</h2>
          <p className="font-mono text-13 text-ink-muted">{spaces.map((name) => token(name).replace("px", "")).join(" · ")} px</p>
        </section>
        <section aria-labelledby="radii-title">
          <h2 id="radii-title" className="mb-3 text-title-4">Corners</h2>
          <ul className="flex gap-3">
            {radii.map((name) => (
              <li key={name} className={`grid h-8 place-items-center font-mono text-12 text-ink-muted ${name === "radius-full" ? "w-12" : "w-8"}`} style={{ borderRadius: `var(--${name})`, boxShadow: "var(--shadow-swatch)" }} title={`${name}: ${token(name)}`}>
                {name === "radius-full" ? "pill" : token(name).replace("px", "")}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="buttons-title">
        <h2 id="buttons-title" className="mb-4 text-title-4">Buttons</h2>
        <div className="flex flex-wrap gap-3">
          <a className={button({ primary: true })} href={SPEC_HREF}>Read the spec</a>
          <Link className={button()} href={JOIN_HREF}>Become a launch partner</Link>
        </div>
      </section>

      <section aria-labelledby="assets-title">
        <h2 id="assets-title" className="mb-4 text-title-4">Brand assets</h2>
        <ul className="grid grid-cols-2 gap-6 max-sm:grid-cols-1">
          {assets.map((asset) => (
            <li key={asset.file} className={asset.width === 1200 ? "col-span-2 max-sm:col-span-1" : ""}>
              <a href={asset.file} download className={`group no-underline ${asset.width === 1200 ? "block" : "flex items-center gap-4"}`} aria-label={`Download ${asset.name.toLowerCase()}`}>
                {asset.width === 1200 ? (
                  <Image src={asset.file} width={asset.width} height={asset.height} className="mb-3 block h-auto w-full rounded-md" alt="" unoptimized />
                ) : (
                  <div className="grid size-24 shrink-0 place-items-center rounded-md bg-surface">
                    <Image src={asset.file} width={asset.width} height={asset.height} className={asset.width === 256 ? "size-20" : "size-16"} alt="" unoptimized />
                  </div>
                )}
                <div>
                  <p className="text-14 font-medium">{asset.name}</p>
                  <p className="mt-1 text-12 text-ink-subtle">{asset.size}</p>
                  <p className="mt-2 text-13 underline decoration-line-control underline-offset-4 group-hover:decoration-ink">Download png</p>
                </div>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="partners-title">
        <h2 id="partners-title" className="mb-4 text-title-4">Partner logos</h2>
        <LaunchPartners />
      </section>

      <section aria-labelledby="illustration-title">
        <h2 id="illustration-title" className="mb-4 text-title-4">Homepage illustration</h2>
        <IllustrationSurface className="grid grid-cols-2 items-center gap-6 rounded-lg p-6 max-sm:grid-cols-1">
          <div>
            <h3 className="mb-3 text-title-3">The rules of each country</h3>
            <p className="text-14 text-ink-muted">Each country has its own rules, in a file of the skill.</p>
          </div>
          <CountryGlobe />
        </IllustrationSurface>
      </section>

      <ProtectionStudy />
      <VideoStudies />

      <footer className="flex items-center justify-between gap-4 text-13">
        <a href="/design/tokens.css" download="aip-tokens.css">Download tokens.css</a>
        <p className="text-ink-subtle">Proposed design tokens.</p>
      </footer>
    </div>
  );
}
