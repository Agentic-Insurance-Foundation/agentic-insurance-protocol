const PARTNERS = [
  { id: "armadillo", name: "Armadillo", url: "https://www.armadillo.one", weight: 5.05 },
  { id: "assurland", name: "Assurland", url: "https://www.assurland.com", weight: 8.08 },
  { id: "aviva", name: "Aviva", url: "https://www.aviva.co.uk", weight: 4.4 },
  { id: "cap-insurance", name: "Cap Insurance", url: "https://www.capinsurancegroup.com", weight: 2.5 },
  { id: "doubtless", name: "Doubtless", url: "https://doubtlesspet.com", weight: 4.81 },
  { id: "ecomp", name: "E-Comp Now", url: "https://www.ecompnow.com", weight: 5.2 },
  { id: "ergo-next", name: "Ergo Next", url: "https://www.nextinsurance.com", weight: 7.11 },
  { id: "europea", name: "Europea", url: "https://europeaseguros.es", weight: 4.5 },
  { id: "everquote", name: "EverQuote", url: "https://www.everquote.com", weight: 7.63 },
  { id: "jerry", name: "Jerry", url: "https://jerry.ai", weight: 3.87 },
  { id: "kinro", name: "Kinro", url: "https://kinro.com", weight: 3.53 },
  { id: "simplis", name: "Simplis", url: "https://www.simplis.fr", weight: 3.88 },
  { id: "stripe", name: "Stripe", url: "https://stripe.com", weight: 2.41 },
  { id: "tuio", name: "Tuio", url: "https://tuio.com", weight: 2.19 },
  { id: "waniwani", name: "Waniwani", url: "https://www.waniwani.ai", weight: 7.36 },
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
          <a className="flex h-full max-w-full min-w-0 items-center justify-center transition-opacity hover:opacity-60" href={partner.url}>
            <img
              style={{ width: Math.round(scale * Math.sqrt(partner.weight)) }}
              className="h-auto max-h-full max-w-full object-contain brightness-0"
              src={`/design/partners/${partner.id}.svg`}
              alt={partner.name}
            />
          </a>
        </li>
      ))}
    </ul>
  );
}
