const PARTNERS = [
  { id: "stripe", name: "Stripe", width: 36 },
  { id: "aviva", name: "Aviva", width: 64 },
  { id: "ergo-next", name: "Ergo Next", width: 76 },
  { id: "waniwani", name: "Waniwani", width: 96 },
  { id: "everquote", name: "EverQuote", width: 84 },
  { id: "doubtless", name: "Doubtless", width: 64 },
  { id: "armadillo", name: "Armadillo", width: 64 },
  { id: "assurland", name: "Assurland", width: 88 },
  { id: "cap-insurance", name: "Cap Insurance", width: 40 },
  { id: "europea", name: "Europea", width: 68 },
  { id: "ecomp", name: "E-Comp Now", width: 80 },
  { id: "kinro", name: "Kinro", width: 52 },
  { id: "simplis", name: "Simplis", width: 60 },
  { id: "tuio", name: "Tuio", width: 32 },
];

export function LaunchPartners({ expanded = false }: { expanded?: boolean }) {
  return (
    <ul className={`grid items-center ${expanded ? "grid-cols-20 gap-x-8 gap-y-10 py-6 max-lg:grid-cols-4 max-sm:grid-cols-2 max-sm:gap-y-6" : "grid-cols-5 gap-x-6 gap-y-2 max-sm:gap-x-3"}`} aria-label="Launch partners">
      {!expanded && <li className="flex h-6 items-center text-14 text-ink-subtle">Launch partners</li>}
      {PARTNERS.map((partner, index) => (
        <li key={partner.id} className={`flex min-w-0 items-center justify-center ${expanded ? `h-16 max-lg:col-span-1 ${index < 4 ? "col-span-5" : "col-span-4"}` : "h-6"}`}>
          <img style={{ width: partner.width * (expanded ? 2 : 1) }} className={`h-auto max-w-full object-contain brightness-0 ${expanded ? "max-h-12" : "max-h-6"}`} src={`/design/partners/${partner.id}.svg`} alt={partner.name} />
        </li>
      ))}
    </ul>
  );
}
