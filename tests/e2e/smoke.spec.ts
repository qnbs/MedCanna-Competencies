import { expect, test } from '@playwright/test';

test.describe('MedCanna smoke checks', () => {
  test('loads cleanly in English and switches to German without uncaught errors', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('./');
    await expect(
      page.getByRole('heading', { name: 'Competency Framework Overview' })
    ).toBeVisible();
    await expect(page.locator('svg.recharts-surface').first()).toBeVisible();

    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page.getByRole('heading', { name: 'Application Settings' })).toBeVisible();

    await page.getByRole('button', { name: /Deutsch/i }).click();
    await expect(page.getByRole('heading', { name: 'Einstellungen' })).toBeVisible();

    await page.getByRole('button', { name: 'Übersicht' }).first().click();
    await expect(page.getByRole('heading', { name: 'Kompetenzrahmen-Übersicht' })).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('navigates between primary views', async ({ page }) => {
    await page.goto('./');

    await page.getByRole('button', { name: 'Curriculum' }).first().click();
    await expect(page.getByPlaceholder(/Search keywords/i)).toBeVisible();

    await page.getByRole('button', { name: 'Simulator' }).first().click();
    await expect(page.getByRole('heading', { name: 'Clinical Dosing Simulator' })).toBeVisible();

    await page.getByRole('button', { name: 'Pharmacology' }).first().click();
    await expect(page.getByText('THC', { exact: false }).first()).toBeVisible();
  });
});
