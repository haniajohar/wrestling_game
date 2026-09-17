import sharp from 'sharp';
import fs from 'fs';

async function maskFace(name) {
  const input = './public/' + name + '_face.jpg';
  const output = './public/' + name + '_face.png';
  if (!fs.existsSync(input)) return;
  const meta = await sharp(input).metadata();
  const w = meta.width;
  const h = meta.height;

  // Keep full face (eyes, nose, mouth, chin, jaw, cheeks, temples) 100% opaque!
  // Only feather the outer 10% edges to blend with the skull
  const mask = Buffer.from(`
  <svg width="${w}" height="${h}">
    <defs>
      <radialGradient id="g" cx="50%" cy="48%" r="50%" fx="50%" fy="48%">
        <stop offset="80%" stop-color="#ffffff" stop-opacity="1"/>
        <stop offset="92%" stop-color="#ffffff" stop-opacity="0.8"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="${w * 0.5}" cy="${h * 0.48}" rx="${w * 0.48}" ry="${h * 0.50}" fill="url(#g)"/>
  </svg>
  `);

  await sharp(input)
    .ensureAlpha()
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toFile(output);
  console.log('Saved full face', output);
}

async function main() {
  for (const f of ['ali', 'tyson', 'rocky', 'cena', 'reigns', 'rock']) {
    await maskFace(f);
  }
  console.log('Finished masking all faces with full coverage!');
}

main().catch(console.error);
