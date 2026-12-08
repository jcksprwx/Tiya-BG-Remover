import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PREVIEW_PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PREVIEW_PORT}`;

function startPreviewServer() {
  const proc = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['vite', 'preview', '--port', String(PREVIEW_PORT), '--host', '127.0.0.1', '--strictPort'],
    { stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' }
  );
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Preview server timeout')), 15000);
    proc.stdout.on('data', (chunk) => {
      if (chunk.toString().includes(String(PREVIEW_PORT))) {
        clearTimeout(timeout);
        resolve(proc);
      }
    });
    proc.stderr.on('data', (chunk) => {
      const msg = chunk.toString();
      if (msg.toLowerCase().includes('error')) {
        console.error('[preview stderr]', msg);
      }
    });
  });
}

async function run() {
  const server = await startPreviewServer();
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      acceptDownloads: true,
    });
    const page = await context.newPage();

    const errors = [];
    page.on('pageerror', (err) => {
      console.error('PAGEERROR:', err.message);
      errors.push(`PAGEERROR: ${err.message}`);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        console.log(`CONSOLE[${msg.type()}]:`, msg.text());
      }
      if (msg.type() === 'error') {
        errors.push(`CONSOLE_ERROR: ${msg.text()}`);
      }
    });

    // 1. Verify all routes render cleanly
    const routes = [
      '/',
      '/remove-background',
      '/features',
      '/how-it-works',
      '/privacy',
      '/terms',
      '/about',
      '/contact',
      '/nonexistent-page-404',
    ];

    for (const route of routes) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
      const h1 = await page.locator('h1').first().textContent();
      console.log(`[route ${route}] H1: ${h1?.trim()}`);
    }

    // 2. Verify mobile viewport responsiveness
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    if (hasOverflow) {
      throw new Error('Horizontal overflow detected on mobile viewport (390px)');
    }
    console.log('[mobile 390px] No horizontal overflow');

    // 3. Generate a real PNG test image via Canvas in browser and run actual AI inference!
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE_URL}/remove-background`, { waitUntil: 'networkidle' });

    const testPngBase64 = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 320;
      c.height = 320;
      const ctx = c.getContext('2d');
      // Bright background
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(0, 0, 320, 320);
      // Distinct central subject (dark indigo circle + silhouette)
      ctx.fillStyle = '#1E1B4B';
      ctx.beginPath();
      ctx.arc(160, 140, 75, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4F46E5';
      ctx.fillRect(105, 195, 110, 90);
      return c.toDataURL('image/png').split(',')[1];
    });

    const tmpImgPath = path.join(process.cwd(), 'tests', 'e2e', 'tmp-test-subject.png');
    fs.writeFileSync(tmpImgPath, Buffer.from(testPngBase64, 'base64'));

    const startTime = Date.now();
    await page.locator('input[type="file"]').first().setInputFiles(tmpImgPath);

    // Wait for either result or error banner
    await Promise.race([
      page.getByRole('button', { name: /Process Another Image/i }).waitFor({ timeout: 30000 }),
      page.locator('[role="alert"]').waitFor({ timeout: 30000 }).then(async () => {
        const alertText = await page.locator('[role="alert"]').textContent();
        throw new Error(`UI Error Alert shown: ${alertText}`);
      }),
    ]);
    const elapsedMs = Date.now() - startTime;
    console.log(`[AI Inference E2E] Completed real ONNX inference in ${elapsedMs} ms`);

    // 4. Verify transparent PNG export works
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download Transparent PNG/i }).click();
    const download = await downloadPromise;
    console.log(`[Export] Downloaded: ${download.suggestedFilename()}`);

    fs.unlinkSync(tmpImgPath);

    if (errors.length > 0) {
      throw new Error(`Console/Page errors observed:\n${errors.join('\n')}`);
    }
    console.log('ALL E2E CHECKS PASSED WITH ZERO ERRORS');
  } finally {
    await browser.close();
    server.kill();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
