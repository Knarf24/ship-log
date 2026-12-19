// The three fonts the cards use, so a card looks the same on any computer.
// The files live in site/fonts. Every one is licensed under the SIL Open Font License.
export const FONTS = [
  { family: "Anton", weight: "400", file: "anton-latin-400-normal.woff2" },
  { family: "Inter", weight: "100 900", file: "inter-latin-wght-normal.woff2" },
  { family: "Geist Mono", weight: "100 900", file: "geist-mono-latin-wght-normal.woff2" },
];

// urlFor(file) says where a font file can be loaded from (a path, or a data: URL).
export const fontFaceCss = (urlFor) =>
  FONTS.map((f) => `@font-face{font-family:"${f.family}";font-weight:${f.weight};font-style:normal;font-display:block;src:url("${urlFor(f.file)}") format("woff2")}`).join("");
