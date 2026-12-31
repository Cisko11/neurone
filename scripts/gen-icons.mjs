// Génère les icônes PWA de Neurone dans public/icons (usage : node scripts/gen-icons.mjs).
import sharp from "sharp";
import { mkdirSync } from "node:fs";

mkdirSync("public/icons", { recursive: true });

function svg({ scale, bg = "#14181c", fg = "#f2eee2", rounded = false }) {
  const size = 512;
  const glyph = 28 * scale;
  const offset = (size - glyph) / 2;
  const radius = rounded ? 112 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" rx="${radius}" fill="${bg}"/>
    <g transform="translate(${offset} ${offset}) scale(${scale})" fill="none">
      <path d="M5 14h6M17 8l5-3M17 14h6M17 20l5 3M11 14l6-6M11 14l6 6" stroke="${fg}" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="5" cy="14" r="2.6" fill="${fg}"/>
      <circle cx="20.5" cy="5" r="2" fill="${fg}"/>
      <circle cx="23" cy="14" r="2.2" fill="#d9482b"/>
      <circle cx="20.5" cy="23" r="2" fill="${fg}"/>
      <circle cx="14" cy="14" r="3.4" fill="${fg}"/>
    </g>
  </svg>`;
}

const targets = [
  { file: "public/icons/icon-192.png", size: 192, opts: { scale: 12 } },
  { file: "public/icons/icon-512.png", size: 512, opts: { scale: 12 } },
  { file: "public/icons/maskable-512.png", size: 512, opts: { scale: 9.5 } },
  { file: "public/icons/apple-touch-icon.png", size: 180, opts: { scale: 12 } },
  { file: "public/icons/favicon-64.png", size: 64, opts: { scale: 12, rounded: true } },
];

for (const t of targets) {
  await sharp(Buffer.from(svg(t.opts))).resize(t.size, t.size).png().toFile(t.file);
  console.log("✓", t.file);
}
