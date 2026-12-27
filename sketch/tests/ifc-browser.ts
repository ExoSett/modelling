import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

export function ifcBrowserTests(path: string): void {
  test('IFC4 download uses the current single frame pair and loads only on demand', async ({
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
      await expect(button).toHaveAccessibleDescription(/Revit 2026, use Insert → Link IFC/);
      const width = page.locator('#cells-wide');
      await width.fill('21');
      await expect(button).toBeDisabled();

      await width.fill('1');
      await page.locator('#building-layout').selectOption('double');
      await expect(button).toBeDisabled();
      await expect(page.locator('#ifc-help')).toContainText('one frame pair');
      await page.locator('#building-layout').selectOption('quadrangle');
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
      async function save(name: string, wide = 1, high = 1) {
        const [file] = await Promise.all([
          page.waitForEvent('download', { timeout: 12000 }),
          button.click(),
        ]);
        expect(file.suggestedFilename()).toBe('exosett-frame-pair.ifc');
        const output = info.outputPath(name + '.ifc');
        await file.saveAs(output);
        const text = await readFile(output, 'utf8');
        expect(text).toContain("FILE_SCHEMA(('IFC4'))");
        expect(text.match(/=IFCBEAM\(/g)).toHaveLength(2 * (3 * wide + 1) * (high + 1));
        expect(text.match(/=IFCCOLUMN\(/g)).toHaveLength(4 * (wide + 1) * high);
        expect(text.match(/=IFCBUILDINGELEMENTPROXY\(/g)).toHaveLength(
          5 * (wide + 1) * (high + 1) + 1,
        );
        expect(text.match(/=IFCBUILDINGELEMENTPROXY\(.*'sample-pod'/g)).toHaveLength(1);
        expect(text).toContain('Withdrawn reference envelope');
        expect(text.match(/=IFCRELCONNECTSWITHREALIZINGELEMENTS\(/g)).toHaveLength(
          (wide + 1) * (high + 1),
        );
        expect(text).toContain('Physical design unspecified');
        expect(text.match(/=IFCBUILDINGSTOREY\(/g)).toHaveLength(high);
        expect(text.match(/=IFCGROUP\(/g)).toHaveLength(2);
        expect(text).toContain('Not for construction');
        expect(text).toContain('END-ISO-10303-21;');
        return text;
      }
      const first = await save('one-bay');
      await page.locator('#service-depth').fill('2.375');
      const second = await save('custom');
      expect(first).not.toContain('2.375');
      expect(second).toContain('2.375');
      await page.locator('#service-depth').fill('1.6');
      await width.fill('3');
      await page.locator('#cells-high').fill('2');
      await expect(button).toBeEnabled();
      await page.locator('#show-module').uncheck();
      await button.scrollIntoViewIfNeeded();
      await page.screenshot({ path: info.outputPath('frame-3x2.png') });
      const [xml] = await Promise.all([
        page.waitForEvent('download'),
        page.locator('#save-xml').click(),
      ]);
      await xml.saveAs(info.outputPath('frame-3x2.xml'));
      const multi = await save('frame-3x2', 3, 2);
      expect(multi).toContain('accommodation-frame-1-N2-1-1');
      await width.fill('5');
      await page.locator('#cells-high').fill('3');
      const [source] = await Promise.all([
        page.waitForEvent('download'),
        page.locator('#save-xml').click(),
      ]);
      await source.saveAs(info.outputPath('frame-5x3.xml'));
      const large = await save('frame-5x3', 5, 3);
      expect(large).toContain('service-frame-1-N5-0-3');
      await page.goto(
        path +
          '?layout=1&h=1&w=1&d=0&roof=none&accommodation_facade=none&module=2&pod_width=3.27&pod_length=8.1&pod_height=3.12',
      );
      await expect(page.locator('#move-module')).toHaveText('Withdraw pod');
      const inserted = await save('custom-pod');
      expect(inserted).toContain("'NominalWidth',$,IFCLENGTHMEASURE(3.27)");
      expect(inserted).toContain('IFCCARTESIANPOINT((0.,-9.55,0.155))');
      expect(faults).toEqual([]);
    } finally {
      await info.attach('first-party-errors', {
        body: JSON.stringify(faults),
        contentType: 'application/json',
      });
    }
  });
}
