import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const PEACH = '#f1916d';
const PURPLE = '#473e66';
const NAVY = '#06142e';
const MAUVE = '#bd83b8';

// Letras desenhadas como traço (sem depender de fonte), num grid de 512.
// Linha de base e altura fixas garantem que nada fique torto.
const S = 30; // espessura do traço
const TOP = 196; // centro do traço superior
const BOT = 316; // centro do traço inferior
const MID = 256;

const H = (x) => `
  <path d="M${x + 15} ${TOP} V${BOT} M${x + 85} ${TOP} V${BOT} M${x + 15} ${MID} H${x + 85}" />`;
const P = (x) => `
  <path d="M${x + 15} ${BOT} V${TOP} H${x + 52} A33 33 0 0 1 ${x + 52} 262 H${x + 15}" />`;
const B = (x) => `
  <path d="M${x + 15} ${BOT} V${TOP} H${x + 50} A30 30 0 0 1 ${x + 50} ${MID} H${x + 15} M${x + 50} ${MID} H${x + 56} A30 30 0 0 1 ${x + 56} ${BOT} H${x + 15}" />`;
const LT = (x) => `<path d="M${x + 34} 214 L${x + 6} ${MID} L${x + 34} 298" />`;
const GT = (x) => `<path d="M${x + 6} 214 L${x + 34} ${MID} L${x + 6} 298" />`;

// larguras externas (incluindo meia espessura de cada lado)
const W_LT = 40;
const W_H = 100;
const W_P = 100;
const W_B = 101;
const GAP_L = 20; // entre letras
const GAP_B = 16; // entre colchete e letra

const total = W_LT + GAP_B + W_H + GAP_L + W_P + GAP_L + W_B + GAP_B + W_LT;
const xs = [];
let cursor = 0;
for (const w of [W_LT, GAP_B, W_H, GAP_L, W_P, GAP_L, W_B, GAP_B, W_LT]) {
  xs.push(cursor);
  cursor += w;
}
const [xLt, , xH, , xP, , xB, , xGt] = xs;

const FIT = 372; // largura útil dentro do círculo
const scale = FIT / total;
const tx = 256 - (total * scale) / 2;
const ty = 256 - 256 * scale;

function svg({ fullBleed }) {
  const bg = fullBleed
    ? `<rect width="512" height="512" fill="${NAVY}"/>
       <circle cx="256" cy="256" r="236" fill="${PEACH}"/>
       <circle cx="256" cy="256" r="208" fill="${PURPLE}"/>`
    : `<circle cx="256" cy="256" r="254" fill="${PEACH}"/>
       <circle cx="256" cy="256" r="222" fill="${PURPLE}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  ${bg}
  <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(4)})" fill="none" stroke-width="${S}">
    <g stroke="${PEACH}" stroke-linecap="round" stroke-linejoin="round">${LT(xLt)}${GT(xGt)}</g>
    <g stroke="${MAUVE}" stroke-linecap="square" stroke-linejoin="miter">${H(xH)}${P(xP)}${B(xB)}</g>
  </g>
</svg>`;
}

const icon = svg({ fullBleed: false });
await writeFile(resolve(root, 'public/favicon.svg'), icon.replace(/>\s+</g, '><').trim() + '\n');
await sharp(Buffer.from(icon)).resize(512, 512).png().toFile(resolve(root, 'public/favicon.png'));
await sharp(Buffer.from(svg({ fullBleed: true })))
  .resize(180, 180)
  .png()
  .toFile(resolve(root, 'public/apple-touch-icon.png'));

console.log('Generated public/favicon.{svg,png}, apple-touch-icon.png');
