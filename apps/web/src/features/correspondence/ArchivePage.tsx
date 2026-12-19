import type { Correspondence } from '@mail/shared';
import { Restore } from '@mui/icons-material';
import { GridActionsCellItem, type GridColDef } from '@mui/x-data-grid';
import { useMemo, useState } from 'react';
import { fr } from '@/i18n/fr';
import { useDialogState } from '@/shared/lib/use-dialog-state';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { CrudDataGrid } from '@/shared/ui/CrudDataGrid';
import { actionsColumn } from '@/shared/ui/columns';
import { PageHeader } from '@/shared/ui/PageHeader';
import { currentYear, YearSelect } from '@/shared/ui/YearSelect';
import { correspondences } from './api';
import { correspondenceColumns as c } from './columns';

/** The archive is every decided correspondence (approved or rejected); restoring puts one back to pending. */
export function ArchivePage() {
  const [year, setYear] = useState(currentYear());
  const dialog = useDialogState<'restore', Correspondence>();
  const openDialog = dialog.open;

  const years = correspondences.useYears().data ?? [];
  const list = correspondences.useList({ year, status: 'decided' });
  const restore = correspondences.useAction('restore', fr.correspondence.restored);

  const columns = useMemo<GridColDef<Correspondence>[]>(
    () => [
      actionsColumn<Correspondence>(({ row }) => [
        <GridActionsCellItem
          key="restore"
          icon={<Restore color="success" />}
          label={fr.archive.restore}
          onClick={() => openDialog('restore', row)}
        />,
      ]),
      c.id,
      c.createdOn,
      c.receivedOn,
      c.decisionOn,
      c.ministry,
      c.service,
      c.category,
      c.analysis,
      c.transmittalSlip,
      c.status,
      c.observation,
      c.approvedProject,
      c.user,
    ],
    [openDialog],
  );

  const id = dialog.row?.id ?? 0;
  return (
    <>
      <PageHeader
        title={fr.archive.title}
        right={<YearSelect value={year} years={years} onChange={setYear} />}
      />
      <CrudDataGrid
        rows={list.data ?? []}
        columns={columns}
        loading={list.isLoading}
        exportName={fr.archive.title}
      />
      <ConfirmDialog
        open={dialog.kind === 'restore'}
        title={fr.archive.restoreTitle}
        message={fr.archive.restoreConfirm(id)}
        confirmLabel={fr.archive.restore}
        confirmColor="success"
        busy={restore.isPending}
        onConfirm={() => restore.mutate({ id }, { onSuccess: dialog.close })}
        onClose={dialog.close}
      />
    </>
  );
}
