import { expect, test } from '@playwright/test';
import { NORMAL, signIn } from './helpers';

const MINISTRY = 'Ministère E2E Finances';

test.describe('correspondence workflow', () => {
  test('create, approve, find in Visa and Archive, restore, delete', async ({ page }) => {
    await signIn(page, NORMAL);

    // --- Create, adding a new nature from inside the form (a dialog within a dialog) ---
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    const form = page.getByRole('dialog', { name: 'AJOUT DE CORRESPONDANCE' });
    await form.getByLabel('Date de création').fill('2026-03-10');
    await form.getByLabel('Ministère').fill(MINISTRY);
    await form.getByLabel('Service').fill('Budget');
    await form.getByLabel('Analyse').fill('Demande de crédit');
    await form.getByLabel('Bordereau').fill('B-E2E-1');

    await form.getByRole('button', { name: 'Ajouter une nature' }).click();
    const natureDialog = page.getByRole('dialog', { name: 'AJOUT DE NATURE' });
    await natureDialog.getByLabel('Nature').fill('Lettre E2E');
    await natureDialog.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(natureDialog).toBeHidden();
    // The new nature is selected, and adding it did NOT submit the parent form.
    await expect(form).toBeVisible();
    await expect(form.getByRole('combobox', { name: 'Nature' })).toHaveValue('Lettre E2E');

    await form.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(page.getByText('Correspondance ajoutée avec succès!')).toBeVisible();
    const row = page.getByRole('row', { name: new RegExp(MINISTRY) });
    await expect(row).toContainText('En attente');
    await expect(row).toContainText('Lettre E2E');

    // --- Approve ---
    await row
      .getByRole('menuitem')
      .or(row.getByRole('button', { name: /plus|more/i }))
      .first()
      .click();
    await page.getByRole('menuitem', { name: 'Viser' }).click();
    const approve = page.getByRole('dialog', { name: 'VISA DE CORRESPONDANCE' });
    await approve.getByLabel('Projet visé').fill('Projet E2E');
    await approve.getByRole('button', { name: 'Viser' }).click();
    await expect(page.getByText('Correspondance visée avec succès!')).toBeVisible();
    await expect(row).toContainText('Visé');

    // --- Visible on the Visa page, with its project ---
    await page.getByRole('link', { name: 'Visa' }).click();
    const approvedRow = page.getByRole('row', { name: new RegExp(MINISTRY) });
    await expect(approvedRow).toContainText('Projet E2E');

    // --- And in the archive, where it can be restored ---
    await page.getByRole('link', { name: 'Archive' }).click();
    const archivedRow = page.getByRole('row', { name: new RegExp(MINISTRY) });
    await expect(archivedRow).toBeVisible();
    await archivedRow
      .getByRole('menuitem', { name: 'Restaurer' })
      .or(archivedRow.getByRole('button', { name: 'Restaurer' }))
      .first()
      .click();
    await page
      .getByRole('dialog', { name: "RESTAURATION D'ARCHIVE" })
      .getByRole('button', { name: 'Restaurer' })
      .click();
    await expect(page.getByText('Correspondance restaurée avec succès!')).toBeVisible();
    await expect(archivedRow).toHaveCount(0);

    // --- Back in the main list as pending, then delete it ---
    await page.getByRole('link', { name: 'Correspondance' }).click();
    const pendingRow = page.getByRole('row', { name: new RegExp(MINISTRY) });
    await expect(pendingRow).toContainText('En attente');
    await pendingRow.getByRole('button', { name: 'Supprimer' }).click();
    await page
      .getByRole('dialog', { name: 'SUPPRESSION DE CORRESPONDANCE' })
      .getByRole('button', { name: 'Supprimer' })
      .click();
    await expect(page.getByText('Correspondance supprimée avec succès!')).toBeVisible();
    await expect(pendingRow).toHaveCount(0);
  });

  test('refuses an incomplete form with field messages and does not close', async ({ page }) => {
    await signIn(page, NORMAL);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    const form = page.getByRole('dialog', { name: 'AJOUT DE CORRESPONDANCE' });
    await form.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(form.getByText('Champ requis').first()).toBeVisible();
    await expect(form).toBeVisible();
  });

  test('dashboard counts today’s correspondence and draws the chart', async ({ page }) => {
    await signIn(page, NORMAL);

    // Seed one record dated today through the API, using the signed-in session.
    const today = new Date().toISOString().slice(0, 10);
    const category = await page.request.post('/api/categories', {
      data: { name: 'Nature dashboard E2E' },
    });
    expect(category.ok()).toBe(true);
    const created = await page.request.post('/api/correspondences', {
      data: {
        createdOn: today,
        receivedOn: today,
        ministry: 'Ministère Dashboard',
        service: 'S',
        categoryId: (await category.json()).id,
        analysis: 'A',
        transmittalSlip: 'B',
      },
    });
    expect(created.ok()).toBe(true);

    await page.getByRole('link', { name: 'Dashboard' }).click();
    await expect(page.getByRole('heading', { name: 'COURRIER DE CORRESPONDANCE' })).toBeVisible();
    // The first section is correspondence: exactly the one record seeded above is today's.
    await expect(page.getByTestId("counter-Aujourd'hui").first()).toHaveText('1');
    await expect(page.getByTestId('counter-Cette année').first()).toHaveText('1');
    await expect(page.getByText('Nombre de correspondance')).toBeVisible();
  });
});
