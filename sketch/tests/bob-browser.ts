import { expect, test } from '@playwright/test';

export function bobChecks(path: string) {
  test('orbiting reveals Bob behind the withdrawn pod', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const canvas = page.locator('#viewport');
    const limePixels = () =>
      canvas.evaluate((source: HTMLCanvasElement) => {
        const copy = document.createElement('canvas');
        copy.width = source.width;
        copy.height = source.height;
        const ctx = copy.getContext('2d')!;
        ctx.drawImage(source, 0, 0);
        const data = ctx.getImageData(0, 0, copy.width, copy.height).data;
        let n = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i]!,
            g = data[i + 1]!,
            b = data[i + 2]!;
          if (g > 90 && g > r * 1.1 && r > b * 1.7) n++;
        }
        return n;
      });
    for (const [name, layout, w, h, d] of [
      ['initial', 1, 1, 1, 0],
      ['five', 1, 5, 3, 0],
      ['double', 2, 5, 3, 2],
      ['quadrangle', 4, 9, 4, 5],
    ] as const) {
      await page.goto(
        name === 'initial'
          ? path
          : path +
              '?layout=' +
              layout +
              '&w=' +
              w +
              '&h=' +
              h +
              '&d=' +
              d +
              '&roof=none&accommodation_facade=none&module=2',
      );
      await expect(page.locator('#cells-wide')).toHaveValue(String(w));
      if (name === 'initial') {
        await expect(page.locator('#move-module')).toHaveText('Insert pod');
        await canvas.screenshot({ path: test.info().outputPath('hidden.png') });
        expect(await limePixels()).toBe(0);
        const box = (await canvas.boundingBox())!;
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + box.height * 0.135, y, { steps: 5 });
        await page.mouse.up();
      }
      await expect.poll(limePixels).toBeGreaterThan(2);
      await canvas.screenshot({ path: test.info().outputPath(name + '.png') });
      if (name === 'initial') {
        await page.locator('#reset-view').click();
        await expect.poll(limePixels).toBe(0);
        await page.locator('#move-module').click();
        await expect(page.locator('#move-module')).toHaveText('Withdraw pod');
        await expect.poll(limePixels).toBeGreaterThan(10);
        await canvas.screenshot({ path: test.info().outputPath('installed.png') });
      }
    }
  });
}
