const TIERS = [
  {
    columns: "grid-cols-3 max-lg:grid-cols-2",
    partners: [
      { id: "aviva", name: "Aviva", width: 170 },
      { id: "doubtless", name: "Doubtless", width: 200 },
      { id: "ergo-next", name: "Ergo Next", width: 212 },
      { id: "everquote", name: "EverQuote", width: 200 },
      { id: "stripe", name: "Stripe", width: 108 },
      { id: "waniwani", name: "Waniwani", width: 252 },
    ],
  },
  {
    columns: "grid-cols-4 max-lg:grid-cols-2",
    partners: [
      { id: "armadillo", name: "Armadillo", width: 150 },
      { id: "assurland", name: "Assurland", width: 180 },
      { id: "cap-insurance", name: "Cap Insurance", width: 105 },
      { id: "ecomp", name: "E-Comp Now", width: 160 },
      { id: "europea", name: "Europea", width: 160 },
      { id: "kinro", name: "Kinro", width: 150 },
      { id: "simplis", name: "Simplis", width: 150 },
      { id: "tuio", name: "Tuio", width: 85 },
    ],
  },
];

export function PartnerLogos() {
  return (
    <div className="grid" aria-label="Launch partners">
      {TIERS.map((tier, index) => (
        <ul key={tier.columns} className={`grid items-center gap-x-8 gap-y-10 py-8 max-sm:gap-x-4 max-sm:gap-y-6 ${tier.columns} ${index > 0 ? "border-t" : ""}`}>
          {tier.partners.map((partner) => (
            <li key={partner.id} className="flex h-16 min-w-0 items-center justify-center max-sm:h-12">
              <img style={{ width: partner.width }} className="h-auto max-h-14 max-w-full object-contain brightness-0" src={`/design/partners/${partner.id}.svg`} alt={partner.name} />
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}
