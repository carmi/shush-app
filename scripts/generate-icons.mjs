import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = join(__dirname, '..', 'public', 'icons');
const svg = await readFile(join(iconsDir, 'icon.svg'));

async function renderPng(svgBuf, size, outFile) {
  await sharp(svgBuf, { density: 400 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(join(iconsDir, outFile));
  console.log(`  wrote ${outFile}`);
}

await renderPng(svg, 192, 'icon-192.png');
await renderPng(svg, 512, 'icon-512.png');

// Maskable: put the art inside the safe zone (inner 80%) on a solid background.
// Render the base icon at 410px and composite it centered on a 512px solid canvas.
const inner = await sharp(svg, { density: 400 }).resize(410, 410).png().toBuffer();
await sharp({
  create: {
    width: 512,
    height: 512,
    channels: 4,
    background: { r: 11, g: 13, b: 26, alpha: 1 },
  },
})
  .composite([{ input: inner, left: 51, top: 51 }])
  .png({ compressionLevel: 9 })
  .toFile(join(iconsDir, 'icon-512-maskable.png'));
console.log('  wrote icon-512-maskable.png');

await writeFile(
  join(iconsDir, 'apple-touch-icon.png'),
  await sharp(svg, { density: 400 }).resize(180, 180).png().toBuffer(),
);
console.log('  wrote apple-touch-icon.png');
