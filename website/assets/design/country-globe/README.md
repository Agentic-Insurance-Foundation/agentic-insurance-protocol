# Country globe

The orthographic globe uses Natural Earth 1:110m geometry distributed by
[World Atlas 2.0.2](https://github.com/topojson/world-atlas). Natural Earth data
is in the public domain; World Atlas code is ISC licensed.

`paths.json` contains the land, graticule, three country outlines (840, 826,
250) and three approximate markers. D3 Geo 3.1.1 and TopoJSON Client 3.1.0
projected them at build-authoring time. No map library runs in the browser.
The component supplies all colours from the design route's semantic tokens.

To regenerate, copy `generate.mjs` into a temporary directory, install
`d3-geo@3.1.1 topojson-client@3.1.0 world-atlas@2.0.2` there, then run:

```sh
node generate.mjs node_modules/world-atlas/countries-110m.json /absolute/path/to/website/assets/design/country-globe/paths.json
```

The projection is centred on the Atlantic (30° west, 30° north), with radius
108 in a 256-square view box. This is an illustration of the draft's three
countries, not a depiction of regulator approval or future availability.
