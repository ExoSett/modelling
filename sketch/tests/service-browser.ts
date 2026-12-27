import { expect, test } from '@playwright/test';

export function serviceBrowserTests(path: string): void {
  test('service depth edits, invalid input, sharing and XML round-trip', async ({ page }, info) => {
    const faults: string[] = [];
    const externalFailures: string[] = [];
    page.on('pageerror', (error) => faults.push(error.message));
    page.on('requestfailed', (request) => {
      const message = `${request.url()}: ${request.failure()?.errorText}`;
      if (new URL(request.url()).origin === new URL(page.url()).origin) faults.push(message);
      else externalFailures.push(message);
    });
    page.on('response', (response) => {
      if (new URL(response.url()).origin === new URL(page.url()).origin && response.status() >= 400)
        faults.push(`${response.status()} ${response.url()}`);
    });
    await page.addInitScript(() => {
      Object.defineProperty(navigator.clipboard, 'writeText', {
        value: async (text: string) => {
          document.documentElement.dataset.copiedLink = text;
        },
      });
    });
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      const field = page.getByLabel('Service frame depth (m)', { exact: true });
      await expect(field).toHaveValue('1.6');
      const canvas = page.locator('#viewport');
      const before = await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL());
      const move = page.locator('#move-module');
      const visible = page.locator('#show-module');
      await field.fill('5');
      await expect(move).toHaveText('Insert pod');
      await expect
        .poll(() => canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL()))
        .not.toBe(before);
      await page.locator('#pod-size').selectOption('3');
      await expect(field).toHaveValue('5');
      for (const layout of ['double', 'quadrangle', 'single']) {
        await page.locator('#building-layout').selectOption(layout);
        await expect(field).toHaveValue('5');
        await expect(move).toHaveText('Insert pod');
        await field.fill('3');
        await expect(move).toHaveText('Insert pod');
        await move.click();
        await field.fill('4');
        await expect(move).toHaveText('Withdraw pod');
        await move.click();
        await visible.uncheck();
        await field.fill('5');
        await expect(visible).not.toBeChecked();
        await visible.check();
        await expect(move).toHaveText('Insert pod');
      }
      await field.fill('2.375');
      expect(await field.evaluate((node: HTMLInputElement) => node.checkValidity())).toBe(true);
      for (const invalid of ['5.01', '1.49', '']) {
        await field.fill(invalid);
        await expect(field).toHaveAttribute('aria-invalid', 'true');
        await expect(field).toHaveCSS('color', 'rgb(199, 37, 37)');
        await page.locator('#copy-link').click();
        await expect(page.locator('html')).toHaveAttribute(
          'data-copied-link',
          /service_depth=2\.375(?:&|$)/,
        );
      }
      await field.fill('1.5');
      await expect(field).toHaveAttribute('aria-invalid', 'false');
      await field.fill('5');
      await page.locator('#building-layout').selectOption('double');
      await page.locator('#depth').fill('0');
      await page.locator('#roof-type').selectOption('gable');
      await expect(move).toHaveText('Insert pod');
      await page.locator('#facade-style').selectOption('brick-window');
      await expect(move).toHaveText('Insert pod');
      await field.scrollIntoViewIfNeeded();
      await page.screenshot({ path: info.outputPath('service-depth-5m.png') });
      const pending = page.waitForEvent('download');
      await page.locator('#save-xml').click();
      const saved = info.outputPath('service-depth.xml');
      await (await pending).saveAs(saved);
      await field.fill('1.6');
      await page.locator('#xml-file').setInputFiles(saved);
      await expect(field).toHaveValue('5');
      await expect(page.locator('#status')).not.toContainText('omitted');
      await page.locator('#copy-link').click();
      const copied = await page.locator('html').getAttribute('data-copied-link');
      await page.goto(copied!);
      await expect(field).toHaveValue('5');
      await expect(page.locator('#pod-size')).toHaveValue('3');
      const invalidUrl = new URL(copied!);
      invalidUrl.searchParams.set('service_depth', 'Infinity');
      await page.goto(invalidUrl.href);
      await expect(field).toHaveValue('1.6');
      await expect(page.locator('#pod-size')).toHaveValue('3');
      await expect(page.locator('#status')).toContainText(
        'Service frame depth is invalid. Using 1.6 m.',
      );
      await expect(page.locator('#webgl-error')).toBeHidden();
      expect(faults).toEqual([]);
    } finally {
      await info.attach('request-errors', {
        body: JSON.stringify({ faults, externalFailures }),
        contentType: 'application/json',
      });
    }
  });
}
