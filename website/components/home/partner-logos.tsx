const PARTNERS = [
  { id: "armadillo", name: "Armadillo", weight: 5.05 },
  { id: "assurland", name: "Assurland", weight: 8.08 },
  { id: "aviva", name: "Aviva", weight: 4.4 },
  { id: "cap-insurance", name: "Cap Insurance", weight: 2.5 },
  { id: "doubtless", name: "Doubtless", weight: 4.81 },
  { id: "ecomp", name: "E-Comp Now", weight: 5.2 },
  { id: "ergo-next", name: "Ergo Next", weight: 7.11 },
  { id: "europea", name: "Europea", weight: 4.5 },
  { id: "everquote", name: "EverQuote", weight: 7.63 },
  { id: "kinro", name: "Kinro", weight: 3.53 },
  { id: "simplis", name: "Simplis", weight: 3.88 },
  { id: "stripe", name: "Stripe", weight: 2.41 },
  { id: "tuio", name: "Tuio", weight: 2.19 },
  { id: "waniwani", name: "Waniwani", weight: 7.36 },
].sort((a, b) => a.name.localeCompare(b.name, "en"));

const SIZES = {
  full: { scale: 56, list: "gap-x-10 gap-y-12 py-6 max-sm:gap-x-4 max-sm:gap-y-6", item: "h-20 max-sm:h-12" },
  compact: { scale: 28, list: "gap-x-5 gap-y-4", item: "h-10" },
};

export function PartnerLogos({ size = "full" }: { size?: keyof typeof SIZES }) {
  const { scale, list, item } = SIZES[size];
  return (
    <ul aria-label="Launch partners" className={`grid grid-cols-5 items-center max-lg:grid-cols-3 ${list}`}>
      {PARTNERS.map((partner) => (
        <li key={partner.id} className={`flex min-w-0 items-center justify-center ${item}`}>
          <img
            style={{ width: Math.round(scale * Math.sqrt(partner.weight)) }}
            className="h-auto max-h-full max-w-full object-contain brightness-0"
            src={`/design/partners/${partner.id}.svg`}
            alt={partner.name}
          />
        </li>
      ))}
    </ul>
  );
}
