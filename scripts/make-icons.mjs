// Renders public/icons/icon.svg to the PNG sizes the PWA manifest and iOS need.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../public/icons');
const svg = readFileSync(resolve(dir, 'icon.svg'), 'utf8');
const BRAND = '#5e6ad2';

// `scale` < 1 leaves a safe margin (maskable icons); iOS and maskable need an opaque square.
const ICONS = [
  { file: 'icon-192.png', size: 192, scale: 1, square: false },
  { file: 'icon-512.png', size: 512, scale: 1, square: false },
  { file: 'maskable-512.png', size: 512, scale: 0.7, square: true },
  { file: 'apple-touch-icon.png', size: 180, scale: 1, square: true },
];

const launch = () => {
  const path = process.env.CHROME_PATH;
  return chromium.launch(path ? { executablePath: path } : { channel: 'chrome' });
};

const browser = await launch();
try {
  for (const { file, size, scale, square } of ICONS) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    const inner = Math.round(size * scale);
    await page.setContent(
      `<body style="margin:0;display:grid;place-items:center;width:${size}px;height:${size}px;background:${square ? BRAND : 'transparent'}">` +
        `<div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></body>`,
    );
    await page.screenshot({ path: resolve(dir, file), omitBackground: !square });
    await page.close();
    console.log(`Wrote ${file}`);
  }
} finally {
  await browser.close();
}
