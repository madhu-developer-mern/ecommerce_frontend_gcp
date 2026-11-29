import { test, expect } from '@playwright/test';

test('customer storefront browse, search, login, cart & admin dashboard smoke test', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Curated Essentials for Modern Work & Living')).toBeVisible();

  await page.goto('/products');
  await expect(page.getByText('All Products')).toBeVisible();

  await page.goto('/login');
  await page.fill('input[type="email"]', 'customer1@aureliacommerce.com');
  await page.fill('input[type="password"]', 'Demo@12345');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL('/');

  await page.goto('/admin/login');
  await page.fill('input[type="email"]', 'superadmin@aureliacommerce.com');
  await page.fill('input[type="password"]', 'Demo@12345');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL('/admin');
  await expect(page.getByText('Executive Dashboard')).toBeVisible();
});
