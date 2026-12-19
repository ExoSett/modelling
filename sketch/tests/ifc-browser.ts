import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

export function ifcBrowserTests(path: string): void {
  test('IFC4 download uses the current one-bay sketch and loads only on demand', async ({
    page,
  }, info) => {
    const faults: string[] = [];
    const requests: string[] = [];
    page.on('pageerror', (e) => faults.push(e.message));
    page.on('request', (r) => requests.push(r.url()));
    page.on('requestfailed', (r) => {
      if (new URL(r.url()).origin === new URL(page.url()).origin)
        faults.push(r.url() + ' ' + r.failure()?.errorText);
    });
    page.on('response', (r) => {
      if (r.status() >= 400 && new URL(r.url()).origin === new URL(page.url()).origin)
        faults.push(r.status() + ' ' + r.url());
    });
    try {
      await page.goto(path);
      const button = page.locator('#save-ifc');
      await expect(button).toBeEnabled();
      const width = page.locator('#cells-wide');
      await width.fill('2');
      await expect(button).toBeDisabled();
      await expect(page.locator('#ifc-help')).toContainText('one bay');
      await width.fill('1');
      await page.locator('#building-layout').selectOption('double');
      await expect(button).toBeDisabled();
      await page.locator('#building-layout').selectOption('single');
      await page.locator('#service-depth').fill('');
      await expect(button).toBeDisabled();
      await page.locator('#service-depth').fill('1.6');
      await expect(button).toBeEnabled();
      await button.scrollIntoViewIfNeeded();
      await page.screenshot({ path: info.outputPath('ifc-control.png') });
      expect(requests.filter((url) => /\.wasm|\/ifc-[\w-]+\.js|\/src\/ifc\.ts/.test(url))).toEqual(
        [],
      );
      async function save(name: string) {
        const [file] = await Promise.all([
          page.waitForEvent('download', { timeout: 12000 }),
          button.click(),
        ]);
        expect(file.suggestedFilename()).toBe('exosett-frame-pair.ifc');
        const output = info.outputPath(name + '.ifc');
        await file.saveAs(output);
        const text = await readFile(output, 'utf8');
        expect(text).toContain("FILE_SCHEMA(('IFC4'))");
        expect(text.match(/=IFCBEAM\(/g)).toHaveLength(16);
        expect(text.match(/=IFCCOLUMN\(/g)).toHaveLength(8);
        expect(text.match(/=IFCBUILDINGELEMENTPROXY\(/g)).toHaveLength(8);
        expect(text).toContain('Not for construction');
        expect(text).toContain('END-ISO-10303-21;');
        return text;
      }
      const first = await save('one-bay');
      await page.locator('#service-depth').fill('2.375');
      const second = await save('custom');
      expect(first).not.toContain('2.375');
      expect(second).toContain('2.375');
      expect(faults).toEqual([]);
    } finally {
      await info.attach('first-party-errors', {
        body: JSON.stringify(faults),
        contentType: 'application/json',
      });
    }
  });
}
