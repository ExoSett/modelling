import { test, expect } from '@playwright/test';
test('export the same frame twice using only local assets', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) =>
    errors.push(r.url() + ' ' + r.failure()?.errorText),
  );
  page.on('response', (r) => {
    if (!r.ok()) errors.push(r.status() + ' ' + r.url());
  });
  page.on('request', (r) => {
    if (!r.url().startsWith('http://127.0.0.1:4187/')) errors.push(r.url());
  });
  try {
    await page.goto('/');
    await page.locator('select').selectOption('demo');
    await page.screenshot({ path: 'test-results/frame.png', fullPage: true });
    for (const name of ['frame', 'repeat']) {
      const download = page.waitForEvent('download', { timeout: 10000 });
      await page.getByRole('button', { name: 'Download IFC' }).click();
      const file = await download;
      expect(file.suggestedFilename()).toBe('exosett-demo-frame.ifc');
      await file.saveAs('test-results/' + name + '.ifc');
    }
    expect(errors).toEqual([]);
  } finally {
    await info.attach('request-errors', {
      body: JSON.stringify(errors),
      contentType: 'application/json',
    });
  }
});

import { readFileSync } from 'node:fs';
test('load a saved frame pair, reject unsupported files and export changed geometry', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('requestfailed', (r) =>
    errors.push(r.url() + ' ' + r.failure()?.errorText),
  );
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (!r.ok()) errors.push(r.status() + ' ' + r.url());
  });
  try {
    await page.goto('/');
    const button = page.getByRole('button', { name: 'Download IFC' });
    const input = page.getByLabel('Open XML');
    const xml = readFileSync('src/one-bay.xml', 'utf8');
    const load = (s: string) =>
      input.setInputFiles({
        name: 'custom.xml',
        mimeType: 'application/xml',
        buffer: Buffer.from(s),
      });
    async function save(name: string) {
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 10000 }),
        button.click(),
      ]);
      expect(download.suggestedFilename()).toBe('exosett-frame-pair.ifc');
      await download.saveAs('test-results/' + name + '.ifc');
    }
    await expect(page.locator('h1')).toHaveText('Frame pair');
    await page.screenshot({ path: 'test-results/pair.png', fullPage: true });
    await save('pair');
    await input.setInputFiles('src/one-bay.xml');
    await expect(page.locator('#source')).toHaveText('one-bay.xml');
    await save('pair-repeat');
    await load(xml.replace(/<moduleTypes>[\s\S]*?<\/moduleTypes>/, ''));
    await expect(page.locator('#source')).toHaveText('custom.xml');
    await save('without-pod');
    const ids = (name: string) =>
      new Set(
        Array.from(
          readFileSync('test-results/' + name + '.ifc', 'utf8').matchAll(
            /=IFC\w+\('([A-Za-z0-9_$]{22})',/g,
          ),
          (match) => match[1],
        ),
      );
    const frame = ids('without-pod');
    const withPod = ids('pair');
    expect(frame.size).toBeGreaterThan(44);
    expect([...frame].every((id) => withPod.has(id))).toBe(true);
    // The sample, site containment, property set and its assignment.
    expect(withPod.size).toBe(frame.size + 4);
    await page.locator('select').selectOption('grid');
    await page.screenshot({
      path: 'test-results/frame-3x2.png',
      fullPage: true,
    });
    await expect(page.locator('dl')).toContainText('32 columns · 60 beams');
    await expect(page.locator('dl')).toContainText('Required couplings12');
    await save('frame-3x2');
    await input.setInputFiles('src/frame-3x2.xml');
    await expect(page.locator('#source')).toHaveText('frame-3x2.xml');
    await save('frame-3x2-repeat');
    await load(
      xml
        .replace('widthCells="1"', 'widthCells="20"')
        .replace('heightCells="1"', 'heightCells="10"'),
    );
    await expect(page.locator('dl')).toContainText('840 columns · 1342 beams');
    await save('frame-20x10');
    for (const invalid of [
      xml.replace('widthCells="1"', 'widthCells="21"'),
      xml.replace('heightCells="1"', 'heightCells="11"'),
      xml.replace('heightCells="1"', 'heightCells="1.5"'),
      xml.replace('depthCells="1"', 'depthCells="2"'),
      xml.replace('1.0.0', '2.0.0'),
      xml.replace('service-frame-1', 'accommodation-frame-1'),
      xml.replace('1.6"', '-1"'),
      '<bad/>',
      xml.replace('</framePairs>', '<framePair/></framePairs>'),
    ]) {
      await load(invalid);
      await expect(page.locator('#source')).toContainText('rejected');
      await expect(button).toBeDisabled();
    }
    await load(xml.split('<applications>')[0] + '</exosettModel>');
    await expect(button).toBeEnabled();
    await load(
      xml
        .replace('rotation="0"', 'rotation="90"')
        .replace('z="0"', 'z="2"')
        .replace('service-frame-1', 'services')
        .replace(
          'width="2.798" height="3.487" depth="1.6" unit="m"',
          'width="2798" height="3487" depth="2000" unit="mm"',
        ),
    );
    await expect(page.locator('dl')).toContainText('8.218');
    await save('rotated');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: 'test-results/pair-mobile.png',
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390);
    expect(errors).toEqual([]);
  } finally {
    await info.attach('request-errors', {
      body: JSON.stringify(errors),
      contentType: 'application/json',
    });
  }
});
