import { test } from '@playwright/test';
import { attachment } from 'allure-js-commons';

test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status !== 'passed') {

    const screenshot = await page.screenshot();

    await attachment(
      'Screenshot',
      screenshot,
      'image/png'
    );
  }
});