const { test, expect } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

test('TC00 - Application starts successfully', async ({ page }) => {
    const errors = [];

    page.on('pageerror', error => {
        errors.push(error.message);
    });

    const url = pathToFileURL(
        path.resolve(__dirname, '../index.html')
    ).href;

    await page.goto(url);
    await expect(page.locator('body')).toBeVisible();

    const title = await page.title();

    console.log('Application title:', title);
    console.log('JavaScript errors:', errors);

    expect(title.length).toBeGreaterThan(0);
    expect(errors).toEqual([]);
});
