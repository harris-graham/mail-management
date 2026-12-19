import type { Correspondence } from '@mail/shared';
import { Add, Delete, Edit, MoveToInbox, SwipeLeft } from '@mui/icons-material';
import { Button, Tooltip } from '@mui/material';
import { GridActionsCellItem, type GridColDef } from '@mui/x-data-grid';
import { useMemo, useState } from 'react';
import { fr } from '@/i18n/fr';
import { useDialogState } from '@/shared/lib/use-dialog-state';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { CrudDataGrid } from '@/shared/ui/CrudDataGrid';
import { actionsColumn } from '@/shared/ui/columns';
import { type DateRange, DateRangeFilter } from '@/shared/ui/DateRangeFilter';
import { PageHeader } from '@/shared/ui/PageHeader';
import { currentYear, YearSelect } from '@/shared/ui/YearSelect';
import { ApproveDialog } from './ApproveDialog';
import { correspondences } from './api';
import { CorrespondenceForm } from './CorrespondenceForm';
import { correspondenceColumns as c } from './columns';

type Kind = 'create' | 'edit' | 'delete' | 'approve' | 'reject';

export function CorrespondencePage() {
  const [year, setYear] = useState(currentYear());
  const [range, setRange] = useState<DateRange | null>(null);
  const dialog = useDialogState<Kind, Correspondence>();
  const openDialog = dialog.open;

  const years = correspondences.useYears().data ?? [];
  const list = correspondences.useList({ year });
  const remove = correspondences.useRemove(fr.correspondence.deleted);
  const reject = correspondences.useAction('reject', fr.correspondence.rejected);

  const rows = useMemo(() => {
    const all = list.data ?? [];
    return range ? all.filter((r) => r.receivedOn >= range.from && r.receivedOn <= range.to) : all;
  }, [list.data, range]);

  const columns = useMemo<GridColDef<Correspondence>[]>(
    () => [
      actionsColumn<Correspondence>(({ row }) => [
        <GridActionsCellItem
          key="edit"
          icon={<Edit color="warning" />}
          label={fr.common.edit}
          onClick={() => openDialog('edit', row)}
        />,
        <GridActionsCellItem
          key="delete"
          icon={<Delete color="error" />}
          label={fr.common.delete}
          onClick={() => openDialog('delete', row)}
        />,
        <GridActionsCellItem
          key="approve"
          icon={<MoveToInbox color="success" />}
          label={fr.correspondence.approve}
          showInMenu
          disabled={row.status !== 'pending'}
          onClick={() => openDialog('approve', row)}
        />,
        <GridActionsCellItem
          key="reject"
          icon={<SwipeLeft />}
          label={fr.correspondence.reject}
          showInMenu
          disabled={row.status !== 'pending'}
          onClick={() => openDialog('reject', row)}
        />,
      ]),
      c.id,
      c.createdOn,
      c.receivedOn,
      c.ministry,
      c.service,
      c.category,
      c.analysis,
      c.transmittalSlip,
      c.status,
      c.observation,
      c.user,
    ],
    [openDialog],
  );

  const formMode = dialog.kind === 'create' || dialog.kind === 'edit' ? dialog.kind : null;
  const id = dialog.row?.id ?? 0;

  return (
    <>
      <PageHeader
        title={fr.correspondence.title}
        left={<DateRangeFilter onApply={setRange} onClear={() => setRange(null)} />}
        right={
          <YearSelect
            value={year}
            years={years}
            onChange={(next) => {
              setYear(next);
              setRange(null);
            }}
          />
        }
      />
      <Tooltip title={fr.common.add}>
        <Button
          variant="contained"
          aria-label={fr.common.add}
          onClick={() => dialog.open('create')}
          sx={{ mb: 1 }}
        >
          <Add />
        </Button>
      </Tooltip>
      <CrudDataGrid
        rows={rows}
        columns={columns}
        loading={list.isLoading}
        exportName={fr.correspondence.title}
      />

      <CorrespondenceForm mode={formMode} row={dialog.row} onClose={dialog.close} />
      <ApproveDialog open={dialog.kind === 'approve'} row={dialog.row} onClose={dialog.close} />
      <ConfirmDialog
        open={dialog.kind === 'delete'}
        title={fr.correspondence.deleteTitle}
        message={fr.correspondence.deleteConfirm(id)}
        confirmLabel={fr.common.delete}
        busy={remove.isPending}
        onConfirm={() => remove.mutate(id, { onSuccess: dialog.close })}
        onClose={dialog.close}
      />
      <ConfirmDialog
        open={dialog.kind === 'reject'}
        title={fr.correspondence.rejectTitle}
        message={fr.correspondence.rejectConfirm(id)}
        confirmLabel={fr.correspondence.reject}
        confirmColor="info"
        busy={reject.isPending}
        onConfirm={() => reject.mutate({ id }, { onSuccess: dialog.close })}
        onClose={dialog.close}
      />
    </>
  );
}
