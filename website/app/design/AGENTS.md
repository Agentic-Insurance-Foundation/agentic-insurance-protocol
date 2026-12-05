# Design reference only

This route presents Luc’s proposed AIP visual system. Keep its palette, typography and layout scoped to `/design`; do not change the production home, global theme, header, footer, registry or OG route as part of this proposal.

`reference-tokens.css` is the proposed token source. The layout reads its declarations onto the route wrapper, the page displays the same values, and `/design/tokens.css` downloads the file. The scoped stylesheet only supplies proposal-specific utilities and hides the marketing shell while this page is mounted. Ronzino WOFF2 and its license are local to this route; Plex Mono comes from the existing root layout.

Components, illustrations and fixed video studies live in `components/design/`. Optimized brand marks, the full share-card preview and 14 original partner SVGs are in `public/design/`. The globe geometry and regeneration source are in `assets/design/country-globe/`. The buyer-protection copy is preserved verbatim from the approved homepage study, without changing production content.

Use sentence case, no forced uppercase, normal letter spacing and the existing proposed tokens. Keep all video-study type upright, with both headline clauses at weight 500. The frame mastheads use the chestnut and black name; the chat header has no mark or divider. Its radius is 8px, its edge is 0.5px with zero blur, its insets are even and its question bubble is fully rounded.

Run the root checks and website build. Verify the design page in the normal desktop viewport, including the protection tabs, asset ratios and token download; Luc explicitly asked not to run responsive tests. Check that navigating back to the home restores its original header, fonts and colours. Keep the currently running preview intact and do not deploy without a request.
