import { readFileSync, writeFileSync } from 'node:fs';
import { geoOrthographic, geoPath, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';
const world = JSON.parse(readFileSync(process.argv[2]));
const projection = geoOrthographic().rotate([30, -30]).translate([128, 128]).scale(108).precision(0.5);
const path = geoPath(projection).digits(1);
const ids = ['840', '826', '250'];
const pins = [[-98, 39], [-3, 55], [2, 46]];
const data = {
  land: path(feature(world, world.objects.land)),
  graticule: path(geoGraticule10()),
  countries: feature(world, world.objects.countries).features.filter(country => ids.includes(country.id)).map(country => ({ id: country.id, path: path(country) })),
  pins: pins.map(point => projection(point).map(n => Math.round(n * 10) / 10)),
};
writeFileSync(process.argv[3], JSON.stringify(data));
console.log('Generated globe geometry:', JSON.stringify(data).length, 'bytes');
