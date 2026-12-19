// Draws a card to a PNG inside the browser. The card HTML is wrapped in an SVG
// image, with the fonts embedded as data URLs because an image cannot load files.
export async function cardToPng({ html, w, h }, fontCss) {
  const withFonts = html.replace("</head>", `<style>${fontCss}</style></head>`);
  const doc = new DOMParser().parseFromString(withFonts, "text/html");
  const xhtml = new XMLSerializer().serializeToString(doc.documentElement);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><foreignObject x="0" y="0" width="${w}" height="${h}">${xhtml}</foreignObject></svg>`;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  // Browsers can draw an SVG image before its embedded fonts are ready, so the
  // second pass (on a fresh image) is the one that is kept.
  for (let pass = 0; pass < 2; pass++) {
    const img = new Image();
    img.src = url;
    await img.decode();
    await new Promise((r) => requestAnimationFrame(r));
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0);
  }
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("The browser could not make the image."))), "image/png"));
}

let fontCssPromise;
// The font files as data URLs, loaded once.
export function embeddedFontCss(fontFaceCss, files, base = "fonts/") {
  fontCssPromise ??= (async () => {
    const urls = {};
    for (const file of files) {
      const bytes = new Uint8Array(await (await fetch(`${base}${file}`)).arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      urls[file] = `data:font/woff2;base64,${btoa(bin)}`;
    }
    return fontFaceCss((f) => urls[f]);
  })();
  return fontCssPromise;
}
