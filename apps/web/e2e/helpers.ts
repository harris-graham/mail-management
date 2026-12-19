import { expect, type Page } from '@playwright/test';

export const ADMIN = { employeeNumber: '900001', password: 'admin-e2e-pass' };
export const NORMAL = { employeeNumber: '900002', password: 'normal-e2e-pass' };

export async function signIn(page: Page, account: { employeeNumber: string; password: string }) {
  await page.goto('/login');
  await page.getByLabel('No. matricule').fill(account.employeeNumber);
  await page.getByLabel('Mot de passe', { exact: true }).fill(account.password);
  await page.getByRole('button', { name: 'Entrer' }).click();
  await expect(page).toHaveURL(/\/correspondences$/);
}
