const { test, expect } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

const url = pathToFileURL(
    path.resolve(__dirname, '../index.html')
).href;

test.beforeEach(async ({ page }) => {
    await page.clock.install();
    await page.goto(url);
    await page.locator('#an').fill('TEST-001');
    await page.locator('#addb').click();
});

test('TC6 - Device disconnect detection', async ({ page }) => {
    await page.locator('#dev').click();
    await page.clock.runFor(7000);

    await expect(page.locator('#al'))
        .toContainText('Missing data detected');

    await expect(page.locator('#banner'))
        .toContainText('Missing data');
});

test('TC7 - Device reconnection', async ({ page }) => {
    await page.locator('#dev').click();
    await page.clock.runFor(7000);
    await page.locator('#dev').click();

    await expect(page.locator('#al'))
        .toContainText('Data stream restored');

    await expect(page.locator('#banner'))
        .toBeEmpty();
});

test('TC8 - Reject offline readings', async ({ page }) => {
    await page.locator('#dev').click();

    const before = await page.evaluate(
        () => S[sel].hist.length
    );

    await page.locator('#v_hr').fill('150');
    await page.locator('#send').click();

    await expect(page.locator('#al'))
        .toContainText('Reading rejected: device is offline');

    const after = await page.evaluate(
        () => S[sel].hist.length
    );

    expect(after).toBe(before);
});

test('TC9 - Data persistence after reload', async ({ page }) => {
    await page.locator('#v_hr').fill('150');
    await page.locator('#send').click();

    await page.clock.runFor(1000);

    const before = await page.evaluate(() => ({
        name: S[sel].name,
        vit: S[sel].vit,
        hist: S[sel].hist,
        alerts: S[sel].alerts
    }));

    await page.reload();

    await expect(page.locator('#list'))
        .toContainText('TEST-001');

    const after = await page.evaluate(() => ({
        name: S[sel].name,
        vit: S[sel].vit,
        hist: S[sel].hist,
        alerts: S[sel].alerts
    }));

    expect(after).toEqual(before);
});

test('TC10 - Automatic reading updates', async ({ page }) => {
    await page.locator('#int').selectOption('10000');
    await page.locator('#live').click();

    await page.clock.runFor(2000);

    const before = await page.evaluate(
        () => S[sel].hist.length
    );

    await page.clock.runFor(10000);

    const after = await page.evaluate(
        () => S[sel].hist.length
    );

    expect(after).toBe(before + 1);
});

test('TC11 - History and alert storage limits', async ({ page }) => {
    const result = await page.evaluate(() => {
        const p = S[sel];

        for (let i = 0; i < 600; i++) {
            reading(p, {
                hr: 150,
                sp: 98,
                tp: 36.7
            }, 'manual');
        }

        return {
            history: p.hist.length,
            alerts: p.alerts.length
        };
    });

    expect(result.history).toBe(500);
    expect(result.alerts).toBe(30);
});
