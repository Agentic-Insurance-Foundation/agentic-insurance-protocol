import { useId } from "react";
import geometry from "@/assets/design/country-globe/paths.json";

export function CountryGlobe() {
  const id = useId();
  return (
    <figure className="grid w-full justify-items-center gap-3">
      <svg viewBox="12 12 232 232" role="img" aria-label="Globe highlighting the United States, United Kingdom and France" className="w-full max-w-[400px]">
        <defs>
          <radialGradient id={`${id}-ocean`} cx="32%" cy="26%" r="80%">
            <stop offset="0" stopColor="var(--canvas)" />
            <stop offset="0.7" stopColor="var(--surface)" />
            <stop offset="1" stopColor="var(--line)" />
          </radialGradient>
          <radialGradient id={`${id}-shade`} cx="35%" cy="30%" r="75%">
            <stop offset="0.65" stopColor="var(--ink)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--ink)" stopOpacity="0.12" />
          </radialGradient>
        </defs>
        <circle cx="128" cy="128" r="108" fill={`url(#${id}-ocean)`} className="stroke-line" strokeWidth="0.5" />
        <path d={geometry.graticule} className="fill-none stroke-ink/15" strokeWidth="0.4" />
        <path d={geometry.land} className="fill-ink/20" />
        {geometry.countries.map((country) => (
          <path key={country.id} d={country.path} className="fill-accent" />
        ))}
        <circle cx="128" cy="128" r="108" fill={`url(#${id}-shade)`} />
        {geometry.pins.map(([x, y], index) => (
          <g key={index}>
            <circle cx={x} cy={y} r="6" className="fill-accent/20" />
            <circle cx={x} cy={y} r="2.5" className="fill-accent stroke-canvas" strokeWidth="1.5" />
          </g>
        ))}
      </svg>
      <figcaption className="text-center text-14 text-ink-subtle">Draft 0.1 · Starting with three countries</figcaption>
    </figure>
  );
}
