import { type Consultation, consultationInputSchema } from '@mail/shared';
import { Add, Delete, Edit } from '@mui/icons-material';
import { Button, Tooltip } from '@mui/material';
import { GridActionsCellItem, type GridColDef } from '@mui/x-data-grid';
import { useMemo, useState } from 'react';
import { fr } from '@/i18n/fr';
import { todayIso } from '@/shared/lib/format';
import { useDialogState } from '@/shared/lib/use-dialog-state';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { CrudDataGrid } from '@/shared/ui/CrudDataGrid';
import { actionsColumn, dateColumn, textColumn } from '@/shared/ui/columns';
import { EntityFormDialog } from '@/shared/ui/EntityFormDialog';
import { FormTextField } from '@/shared/ui/FormTextField';
import { PageHeader } from '@/shared/ui/PageHeader';
import { currentYear, YearSelect } from '@/shared/ui/YearSelect';
import { consultations } from './api';

type Kind = 'create' | 'edit' | 'delete';
type Values = {
  arrivedOn: string;
  description: string;
  origin: string;
  postedOn: string;
  bidDeadline: string;
};

const emptyValues = (): Values => ({
  arrivedOn: todayIso(),
  description: '',
  origin: '',
  postedOn: todayIso(),
  bidDeadline: '',
});
const toValues = (row: Consultation): Values => ({
  arrivedOn: row.arrivedOn,
  description: row.description,
  origin: row.origin,
  postedOn: row.postedOn,
  bidDeadline: row.bidDeadline,
});

export function ConsultationPage() {
  const [year, setYear] = useState(currentYear());
  const dialog = useDialogState<Kind, Consultation>();
  const openDialog = dialog.open;
  const years = consultations.useYears().data ?? [];
  const list = consultations.useList({ year });
  const create = consultations.useCreate<Values>(fr.consultation.added);
  const update = consultations.useUpdate<Values>(fr.consultation.updated);
  const remove = consultations.useRemove(fr.consultation.deleted);

  const columns = useMemo<GridColDef<Consultation>[]>(
    () => [
      actionsColumn<Consultation>(({ row }) => [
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
      ]),
      textColumn<Consultation>('id', fr.common.orderNumber, { maxWidth: 110 }),
      dateColumn<Consultation>('arrivedOn', fr.consultation.arrivedOn),
      textColumn<Consultation>('description', fr.consultation.description, { flex: 2 }),
      textColumn<Consultation>('origin', fr.consultation.origin),
      dateColumn<Consultation>('postedOn', fr.consultation.postedOn),
      dateColumn<Consultation>('bidDeadline', fr.consultation.bidDeadline),
      textColumn<Consultation>('username', fr.common.user),
    ],
    [openDialog],
  );

  const formMode = dialog.kind === 'create' || dialog.kind === 'edit' ? dialog.kind : null;
  return (
    <>
      <PageHeader
        title={fr.consultation.title}
        right={<YearSelect value={year} years={years} onChange={setYear} />}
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
        rows={list.data ?? []}
        columns={columns}
        loading={list.isLoading}
        exportName={fr.consultation.title}
      />
      <EntityFormDialog
        mode={formMode}
        row={dialog.row}
        schema={consultationInputSchema}
        titles={{ create: fr.consultation.addTitle, edit: fr.consultation.editTitle }}
        emptyValues={emptyValues}
        toValues={toValues}
        onSubmit={(values, mode, row) =>
          mode === 'edit' && row
            ? update.mutateAsync({ id: row.id, input: values })
            : create.mutateAsync(values)
        }
        onClose={dialog.close}
      >
        {(form) => (
          <>
            <FormTextField
              form={form}
              name="arrivedOn"
              label={fr.consultation.arrivedOn}
              type="date"
            />
            <FormTextField form={form} name="description" label={fr.consultation.description} />
            <FormTextField form={form} name="origin" label={fr.consultation.origin} />
            <FormTextField
              form={form}
              name="postedOn"
              label={fr.consultation.postedOn}
              type="date"
            />
            <FormTextField
              form={form}
              name="bidDeadline"
              label={fr.consultation.bidDeadline}
              type="date"
            />
          </>
        )}
      </EntityFormDialog>
      <ConfirmDialog
        open={dialog.kind === 'delete'}
        title={fr.consultation.deleteTitle}
        message={fr.consultation.deleteConfirm(dialog.row?.id ?? 0)}
        confirmLabel={fr.common.delete}
        busy={remove.isPending}
        onConfirm={() => dialog.row && remove.mutate(dialog.row.id, { onSuccess: dialog.close })}
        onClose={dialog.close}
      />
    </>
  );
}
