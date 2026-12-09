import { expect, test } from '@playwright/test';

export function podBrowserTests(path: string): void {
  test('pod presets render, animate, export and reload numeric geometry', async ({
    page,
  }, info) => {
    const faults: string[] = [];
    page.on('pageerror', (error) => faults.push(error.message));
    const externalFailures: string[] = [];
    page.on('requestfailed', (request) => {
      const failure = `${request.url()}: ${request.failure()?.errorText}`;
      // The release contract checks first-party assets. Preserve optional analytics
      // failures separately; local rendering must not depend on the internet.
      if (new URL(request.url()).origin === new URL(page.url()).origin) faults.push(failure);
      else externalFailures.push(failure);
    });
    page.on('response', (response) => {
      if (
        new URL(response.url()).origin === new URL(page.url()).origin &&
        response.status() >= 400
      ) {
        faults.push(`${response.status()} ${response.url()}`);
      }
    });
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      const select = page.locator('#pod-size');
      await expect(select).toHaveValue('0');
      await expect(select.locator('option')).toHaveCount(4);
      await page.locator('#cells-wide').fill('0');
      await select.selectOption('3');
      await expect(select).toHaveValue('0');
      await page.locator('#cells-wide').fill('1');
      await page.screenshot({ path: info.outputPath('pod-legacy.png') });
      const canvas = page.locator('#viewport');
      let previous = await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL());
      for (const value of ['1', '2', '3']) {
        await select.selectOption(value);
        await expect
          .poll(() => canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL()))
          .not.toBe(previous);
        previous = await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL());
      }
      await page.locator('#building-layout').selectOption('quadrangle');
      await page.locator('#cells-wide').fill('3');
      await page.locator('#cells-high').fill('2');
      await page.locator('#roof-type').selectOption('space-frame');
      await page.locator('#move-module').click();
      await page.locator('#facade-style').selectOption('brick-window');
      await expect(page.locator('#move-module')).toBeDisabled();
      await page.screenshot({ path: info.outputPath('pod-large.png') });
      const pending = page.waitForEvent('download');
      await page.locator('#save-xml').click();
      const download = await pending;
      const saved = info.outputPath('large.xml');
      await download.saveAs(saved);
      await select.selectOption('0');
      await page.locator('#xml-file').setInputFiles(saved);
      await expect(select).toHaveValue('3');
      await expect(page.locator('#status')).not.toContainText('omitted');
      await expect(page.locator('#webgl-error')).toBeHidden();
      expect(faults).toEqual([]);
    } finally {
      await info.attach('request-errors', {
        body: JSON.stringify({ faults, externalFailures }),
        contentType: 'application/json',
      });
    }
  });
  test('numeric custom URLs show Custom and invalid dimensions warn', async ({ page }) => {
    const query =
      '?layout=1&h=1&w=1&d=0&roof=none&accommodation_facade=none&pod_length=8&pod_width=3.2&pod_height=3.1';
    await page.goto(path + query);
    await expect(page.locator('#pod-size')).toHaveValue('-1');
    await expect(page.locator('#pod-size option:checked')).toHaveText('Custom');
    await page.locator('#pod-size').selectOption('1');
    await expect(page.locator('#pod-size option')).toHaveCount(4);
    await page.goto(path + query.replace('pod_length=8', 'pod_length=999'));
    await expect(page.locator('#pod-size')).toHaveValue('0');
    await expect(page.locator('#status')).toContainText('Using the ISO default');
  });
}
