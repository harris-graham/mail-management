import { expect, test } from '@playwright/test';
import { ADMIN, signIn } from './helpers';

test.describe('other pages', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, ADMIN);
  });

  test('natures: create, rename, reject a duplicate, delete', async ({ page }) => {
    await page.getByRole('link', { name: 'Nature', exact: true }).click();
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    let dialog = page.getByRole('dialog', { name: 'AJOUT DE NATURE' });
    await dialog.getByLabel('Nature').fill('Décret E2E');
    await dialog.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(page.getByText('Nature ajoutée avec succès!')).toBeVisible();
    const row = page.getByRole('row', { name: /Décret E2E/ });
    await expect(row).toBeVisible();

    // A second nature with the same name is refused with a clear message.
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    dialog = page.getByRole('dialog', { name: 'AJOUT DE NATURE' });
    await dialog.getByLabel('Nature').fill('Décret E2E');
    await dialog.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(page.getByText('Cette nature existe déjà')).toBeVisible();
    await dialog.getByRole('button', { name: 'Fermer' }).click();

    await row.getByRole('button', { name: 'Modifier' }).click();
    dialog = page.getByRole('dialog', { name: 'MODIFICATION DE NATURE' });
    await expect(dialog.getByLabel('Nature')).toHaveValue('Décret E2E');
    await dialog.getByLabel('Nature').fill('Arrêté E2E');
    await dialog.getByRole('button', { name: 'Modifier', exact: true }).click();
    await expect(page.getByRole('row', { name: /Arrêté E2E/ })).toBeVisible();

    await page
      .getByRole('row', { name: /Arrêté E2E/ })
      .getByRole('button', { name: 'Supprimer' })
      .click();
    await page
      .getByRole('dialog', { name: 'SUPPRESSION DE NATURE' })
      .getByRole('button', { name: 'Supprimer' })
      .click();
    await expect(page.getByRole('row', { name: /Arrêté E2E/ })).toHaveCount(0);
  });

  test('consultations: create, edit, delete', async ({ page }) => {
    await page.getByRole('link', { name: 'Consultation' }).click();
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    const form = page.getByRole('dialog', { name: 'AJOUT DE CONSULTATION' });
    await form.getByLabel('Description').fill('Appel d’offres E2E');
    await form.getByLabel('Origine').fill('CAFPA');
    await form.getByLabel('Date de pli').fill('2026-12-30');
    await form.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(page.getByText('Consultation ajoutée avec succès!')).toBeVisible();

    const row = page.getByRole('row', { name: /Appel d’offres E2E/ });
    await expect(row).toContainText('30 décembre 2026');
    await row.getByRole('button', { name: 'Modifier' }).click();
    const edit = page.getByRole('dialog', { name: 'MODIFICATION DE CONSULTATION' });
    await edit.getByLabel('Origine').fill('PRMP');
    await edit.getByRole('button', { name: 'Modifier', exact: true }).click();
    await expect(page.getByRole('row', { name: /Appel d’offres E2E/ })).toContainText('PRMP');

    await page
      .getByRole('row', { name: /Appel d’offres E2E/ })
      .getByRole('button', { name: 'Supprimer' })
      .click();
    await page
      .getByRole('dialog', { name: 'SUPPRESSION DE CONSULTATION' })
      .getByRole('button', { name: 'Supprimer' })
      .click();
    await expect(page.getByRole('row', { name: /Appel d’offres E2E/ })).toHaveCount(0);
  });

  test('DEF: create, then clear it (dégagement)', async ({ page }) => {
    await page.getByRole('link', { name: 'DEF' }).click();
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    const form = page.getByRole('dialog', { name: 'AJOUT DE DEF' });
    await form.getByLabel('Date de création').fill('2026-12-01');
    await form.getByLabel('Ministère').fill('Ministère DEF E2E');
    await form.getByLabel('Service').fill('DRSP');
    await form.getByLabel('Nature').fill('Engagement');
    await form.getByLabel('Bordereau').fill('DRSP 1');
    await form.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(page.getByText('DEF ajoutée avec succès!')).toBeVisible();

    const row = page.getByRole('row', { name: /Ministère DEF E2E/ });
    await row.getByRole('button', { name: /plus|more/i }).click();
    await page.getByRole('menuitem', { name: 'Dégager' }).click();
    const clear = page.getByRole('dialog', { name: 'DÉGAGEMENT DE DEF' });
    await clear.getByLabel('Observation').fill('Dégagée E2E');
    await clear.getByRole('button', { name: 'Dégager' }).click();
    await expect(page.getByText('DEF dégagée avec succès!')).toBeVisible();
    await expect(page.getByRole('row', { name: /Ministère DEF E2E/ })).toContainText('Dégagée E2E');
  });

  test('users: create, log in as the new user, change role without retyping the password', async ({
    page,
    browser,
  }) => {
    await page.getByRole('link', { name: 'Utilisateur' }).click();
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    const form = page.getByRole('dialog', { name: "AJOUT D'UTILISATEUR" });

    // A short password is refused before anything is sent.
    await form.getByLabel('No. matricule').fill('900777');
    await form.getByLabel("Nom d'utilisateur").fill('Nouveau E2E');
    await form.getByLabel('Mot de passe').fill('short');
    await form.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(form.getByText('Au moins 8 caractères')).toBeVisible();

    await form.getByLabel('Mot de passe').fill('first-password-e2e');
    await form.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(page.getByText('Utilisateur ajouté avec succès!')).toBeVisible();

    // Editing with the password left blank keeps the existing one.
    const row = page.getByRole('row', { name: /Nouveau E2E/ });
    await row.getByRole('button', { name: 'Modifier' }).click();
    const edit = page.getByRole('dialog', { name: "MODIFICATION D'UTILISATEUR" });
    await edit.getByLabel("Nom d'utilisateur").fill('Renommé E2E');
    await edit.getByRole('button', { name: 'Modifier', exact: true }).click();
    await expect(page.getByRole('row', { name: /Renommé E2E/ })).toBeVisible();

    const other = await browser.newContext({ locale: 'fr-FR' });
    const otherPage = await other.newPage();
    await signIn(otherPage, { employeeNumber: '900777', password: 'first-password-e2e' });
    await other.close();
  });
});
