const { test, expect } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

const url = pathToFileURL(
    path.resolve(__dirname, '../index.html')
).href;

test.beforeEach(async ({ page }) => {
    await page.goto(url);
    await page.locator('#an').fill('TEST-001');
    await page.locator('#aw').fill('OR-1');
    await page.locator('#addb').click();
});

test('TC1 - Add, edit and delete patient', async ({ page }) => {
    await expect(page.locator('#list .card')).toHaveCount(1);
    await expect(page.locator('#list')).toContainText('TEST-001');

    await page.locator('#f_n').fill('TEST-002');
    await page.locator('#f_n').press('Tab');

    await expect(page.locator('#list')).toContainText('TEST-002');

    await page.locator('#del').click();
    await expect(page.locator('#list .card')).toHaveCount(0);
});

test('TC2 - Normal vital signs', async ({ page }) => {
    await page.locator('#v_hr').fill('75');
    await page.locator('#v_sp').fill('98');
    await page.locator('#v_tp').fill('36.7');
    await page.locator('#send').click();

    await expect(page.locator('#al .al')).toHaveCount(0);
    await expect(page.locator('#banner')).toBeEmpty();
});

test('TC3 - Abnormal heart rate', async ({ page }) => {
    await page.locator('#v_hr').fill('150');
    await page.locator('#send').click();

    await expect(page.locator('#al')).toContainText('HR = 150');
    await expect(page.locator('#banner')).toContainText('ALERT');
});

test('TC4 - Threshold modification', async ({ page }) => {
    await page.locator('[data-th="hrMax"]').fill('65');
    await page.locator('[data-th="hrMax"]').press('Tab');

    await expect(page.locator('#banner')).toContainText('ALERT');
});

test('TC5 - Alert acknowledgement', async ({ page }) => {
    await page.locator('#v_hr').fill('150');
    await page.locator('#send').click();

    await page.locator('#al [data-ack]').first().click();

    await expect(page.locator('#al')).toContainText('acknowledged');
    await expect(page.locator('#banner')).toBeEmpty();
});
