import { expect, test } from '@playwright/test';
import { ADMIN, NORMAL, signIn } from './helpers';

test.describe('access control', () => {
  test('redirects anonymous visitors to the login page', async ({ page }) => {
    await page.goto('/correspondences');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'AUTHENTIFICATION' })).toBeVisible();
  });

  test('rejects a wrong password with a message and stays on login', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('No. matricule').fill(ADMIN.employeeNumber);
    await page.getByLabel('Mot de passe', { exact: true }).fill('wrong-password');
    await page.getByRole('button', { name: 'Entrer' }).click();
    await expect(page.getByText('Informations d’identification invalides')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('shows client-side validation before calling the server', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Entrer' }).click();
    await expect(page.getByText('Champ requis').first()).toBeVisible();
  });

  test('admin sees the users page; a normal user does not and cannot open it', async ({ page }) => {
    await signIn(page, ADMIN);
    await expect(page.getByRole('link', { name: 'Utilisateur' })).toBeVisible();
    await page.getByRole('link', { name: 'Utilisateur' }).click();
    await expect(page.getByRole('heading', { name: 'UTILISATEUR' })).toBeVisible();

    await page.getByRole('button', { name: 'Compte' }).click();
    await page.getByRole('menuitem', { name: 'Se déconnecter' }).click();
    await page.getByRole('button', { name: 'Oui' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await signIn(page, NORMAL);
    await expect(page.getByRole('link', { name: 'Utilisateur' })).toHaveCount(0);
    await page.goto('/users');
    await expect(page).toHaveURL(/\/correspondences$/);

    // The server refuses too, independent of what the page shows.
    const status = await page.evaluate(async () => (await fetch('/api/users')).status);
    expect(status).toBe(403);
  });

  test('logging out ends the session on the server', async ({ page }) => {
    await signIn(page, NORMAL);
    await page.getByRole('button', { name: 'Compte' }).click();
    await page.getByRole('menuitem', { name: 'Se déconnecter' }).click();
    await page.getByRole('button', { name: 'Oui' }).click();
    await expect(page).toHaveURL(/\/login$/);
    const status = await page.evaluate(async () => (await fetch('/api/correspondences')).status);
    expect(status).toBe(401);
  });
});
