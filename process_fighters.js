import sharp from 'sharp';
import path from 'path';

const brainDir = 'C:\\Users\\ALH\\.gemini\\antigravity\\brain\\e97d7ede-1e8b-48b0-bae1-f9521ce719d2';
const publicDir = 'C:\\Users\\ALH\\.gemini\\antigravity\\scratch\\wrestling-3d\\public';

const fighters = [
  {
    input: path.join(brainDir, 'tyson_greenscreen_1788880830065.jpg'),
    output: path.join(publicDir, 'tyson_fighter.png')
  },
  {
    input: path.join(brainDir, 'ali_greenscreen_1788880697672.jpg'),
    output: path.join(publicDir, 'ali_fighter.png')
  },
  {
    input: path.join(brainDir, 'rocky_clean_greenscreen_1788886231528.jpg'),
    output: path.join(publicDir, 'rocky_fighter.png')
  }
];

async function removeGreenScreen(inputPath, outputPath) {
  const image = sharp(inputPath);
  const { data, info } = await image.raw().ensureAlpha().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;

  const isGreen = (r, g, b) => {
    return g > 85 && (g > r * 1.2) && (g > b * 1.2);
  };

  // Flood fill from border
  const visited = new Uint8Array(width * height);
  const queue = [];

  for (let x = 0; x < width; x++) {
    queue.push(x, 0);
    queue.push(x, height - 1);
    visited[x] = 1;
    visited[(height - 1) * width + x] = 1;
  }
  for (let y = 0; y < height; y++) {
    queue.push(0, y);
    queue.push(width - 1, y);
    visited[y * width] = 1;
    visited[y * width + (width - 1)] = 1;
  }

  let head = 0;
  while (head < queue.length) {
    const cx = queue[head++];
    const cy = queue[head++];
    const idx = cy * width + cx;
    const pIdx = idx * 4;

    const r = data[pIdx];
    const g = data[pIdx + 1];
    const b = data[pIdx + 2];

    if (isGreen(r, g, b)) {
      data[pIdx + 3] = 0; // Transparent

      const neighbors = [
        [cx + 1, cy],
        [cx - 1, cy],
        [cx, cy + 1],
        [cx, cy - 1]
      ];

      for (let i = 0; i < 4; i++) {
        const nx = neighbors[i][0];
        const ny = neighbors[i][1];
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const nIdx = ny * width + nx;
          if (!visited[nIdx]) {
            visited[nIdx] = 1;
            queue.push(nx, ny);
          }
        }
      }
    }
  }

  // Also clean enclosed regions (between arms/legs) that are green
  for (let i = 0; i < data.length; i += channels) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (isGreen(r, g, b)) {
      data[i + 3] = 0;
    }
  }

  // De-spill green edge fringe
  for (let i = 0; i < data.length; i += channels) {
    if (data[i + 3] > 0) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (g > r && g > b) {
        data[i + 1] = Math.round((r + b) / 2);
      }
    }
  }

  await sharp(data, {
    raw: {
      width,
      height,
      channels: 4
    }
  }).png({ compressionLevel: 8 }).toFile(outputPath);

  console.log(`Successfully generated clean cutout: ${outputPath}`);
}

async function run() {
  for (const f of fighters) {
    try {
      await removeGreenScreen(f.input, f.output);
    } catch (err) {
      console.error(`Error processing ${f.input}:`, err);
    }
  }
}

run();
