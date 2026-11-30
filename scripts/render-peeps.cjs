/**
 * Renders the landing page people (public/illustrations/*.svg) from Open Peeps.
 *
 * Open Peeps by Pablo Stanley is CC0 (public domain); react-peeps is MIT.
 * The package is only needed to regenerate the files, so it is not a project
 * dependency. Run from a scratch folder:
 *
 *   npm i react-peeps@0.1.10 react@18 react-dom@18 playwright
 *   node /path/to/scripts/render-peeps.cjs /path/to/public/illustrations
 *
 * Each figure is cropped to its drawing with a small margin.
 */
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const Peep = require("react-peeps").default;
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const INK = "#1d1d1f";
// backgroundColor fills skin (and some clothing), so it is a skin tone.
const CAST = {
  "student-hijab-standing": { body: "ShirtPantsBW", hair: "Hijab", face: "Smile", backgroundColor: "#e8b98f" },
  "student-sitting": { body: "MediumBW", hair: "ShortWavy", face: "Calm", accessory: "GlassRound", backgroundColor: "#d9a072" },
  "student-phone": { body: "Device", hair: "Hijab", face: "SmileBig", backgroundColor: "#f0c9a2" },
  "student-reading": { body: "Paper", hair: "Bun", face: "Smile", backgroundColor: "#b9784c" },
  "student-pointing": { body: "PointingUp", hair: "Short", face: "Cheeky", backgroundColor: "#d29a6c" },
  librarian: { body: "BlazerBlackTee", hair: "GrayBun", face: "Smile", accessory: "GlassRoundThick", backgroundColor: "#e3ad85" },
};

(async () => {
  const outDir = process.argv[2] || "public/illustrations";
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [name, props] of Object.entries(CAST)) {
    const raw = renderToStaticMarkup(React.createElement(Peep, { ...props, strokeColor: INK }));
    await page.setContent(`<body style="margin:0">${raw}</body>`);
    const box = await page.evaluate(() => {
      const r = document.querySelector("svg > g").getBBox();
      return [r.x, r.y, r.width, r.height];
    });
    const pad = 12;
    const viewBox = [Math.floor(box[0] - pad), Math.floor(box[1] - pad), Math.ceil(box[2] + pad * 2), Math.ceil(box[3] + pad * 2)].join(" ");
    const svg = raw
      .replace(/<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img">`)
      .replace(/(\d+\.\d{2})\d+/g, "$1");
    fs.writeFileSync(path.join(outDir, `${name}.svg`), svg);
    console.log("wrote", name);
  }
  await browser.close();
})();
