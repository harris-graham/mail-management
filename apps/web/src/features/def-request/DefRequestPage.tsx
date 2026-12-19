import { clearDefRequestSchema, type DefRequest, defRequestInputSchema } from '@mail/shared';
import { Add, Delete, Edit, TaskAlt } from '@mui/icons-material';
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
import { defRequests } from './api';

type Kind = 'create' | 'edit' | 'delete' | 'clear';
type Values = {
  createdOn: string;
  receivedOn: string;
  ministry: string;
  service: string;
  nature: string;
  transmittalSlip: string;
};

const emptyValues = (): Values => ({
  createdOn: '',
  receivedOn: todayIso(),
  ministry: '',
  service: '',
  nature: '',
  transmittalSlip: '',
});
const toValues = (row: DefRequest): Values => ({
  createdOn: row.createdOn ?? '',
  receivedOn: row.receivedOn,
  ministry: row.ministry ?? '',
  service: row.service ?? '',
  nature: row.nature,
  transmittalSlip: row.transmittalSlip ?? '',
});

export function DefRequestPage() {
  const [year, setYear] = useState(currentYear());
  const dialog = useDialogState<Kind, DefRequest>();
  const openDialog = dialog.open;
  const years = defRequests.useYears().data ?? [];
  const list = defRequests.useList({ year });
  const create = defRequests.useCreate<Values>(fr.def.added);
  const update = defRequests.useUpdate<Values>(fr.def.updated);
  const remove = defRequests.useRemove(fr.def.deleted);
  const clear = defRequests.useAction<{ observation: string }>('clear', fr.def.cleared);

  const columns = useMemo<GridColDef<DefRequest>[]>(
    () => [
      actionsColumn<DefRequest>(({ row }) => [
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
          key="clear"
          icon={<TaskAlt />}
          label={fr.def.clear}
          showInMenu
          disabled={row.observation !== null}
          onClick={() => openDialog('clear', row)}
        />,
      ]),
      textColumn<DefRequest>('id', fr.common.orderNumber, { maxWidth: 110 }),
      dateColumn<DefRequest>('createdOn', fr.correspondence.createdOn),
      dateColumn<DefRequest>('receivedOn', fr.correspondence.receivedOn),
      textColumn<DefRequest>('ministry', fr.correspondence.ministry),
      textColumn<DefRequest>('service', fr.correspondence.service),
      textColumn<DefRequest>('nature', fr.def.nature),
      textColumn<DefRequest>('transmittalSlip', fr.correspondence.transmittalSlip),
      textColumn<DefRequest>('observation', fr.correspondence.observation),
      textColumn<DefRequest>('username', fr.common.user),
    ],
    [openDialog],
  );

  const formMode = dialog.kind === 'create' || dialog.kind === 'edit' ? dialog.kind : null;
  return (
    <>
      <PageHeader
        title={fr.def.title}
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
        exportName={fr.def.title}
      />
      <EntityFormDialog
        mode={formMode}
        row={dialog.row}
        schema={defRequestInputSchema}
        titles={{ create: fr.def.addTitle, edit: fr.def.editTitle }}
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
              name="createdOn"
              label={fr.correspondence.createdOn}
              type="date"
            />
            <FormTextField
              form={form}
              name="receivedOn"
              label={fr.correspondence.receivedOn}
              type="date"
            />
            <FormTextField form={form} name="ministry" label={fr.correspondence.ministry} />
            <FormTextField form={form} name="service" label={fr.correspondence.service} />
            <FormTextField form={form} name="nature" label={fr.def.nature} />
            <FormTextField
              form={form}
              name="transmittalSlip"
              label={fr.correspondence.transmittalSlip}
            />
          </>
        )}
      </EntityFormDialog>
      <EntityFormDialog
        mode={dialog.kind === 'clear' ? 'create' : null}
        row={dialog.row}
        schema={clearDefRequestSchema}
        titles={{ create: fr.def.clearTitle, edit: fr.def.clearTitle }}
        submit={{ label: fr.def.clear, color: 'success' }}
        emptyValues={() => ({ observation: '' })}
        toValues={() => ({ observation: '' })}
        onSubmit={(values, _mode, row) =>
          row
            ? clear.mutateAsync({ id: row.id, body: values })
            : Promise.reject(new Error('No DEF selected'))
        }
        onClose={dialog.close}
      >
        {(form) => (
          <FormTextField
            form={form}
            name="observation"
            label={fr.correspondence.observation}
            autoFocus
          />
        )}
      </EntityFormDialog>
      <ConfirmDialog
        open={dialog.kind === 'delete'}
        title={fr.def.deleteTitle}
        message={fr.def.deleteConfirm(dialog.row?.id ?? 0)}
        confirmLabel={fr.common.delete}
        busy={remove.isPending}
        onConfirm={() => dialog.row && remove.mutate(dialog.row.id, { onSuccess: dialog.close })}
        onClose={dialog.close}
      />
    </>
  );
}
