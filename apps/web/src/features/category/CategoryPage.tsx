import { type Category, categoryInputSchema } from '@mail/shared';
import { Add, Delete, Edit } from '@mui/icons-material';
import { Button, Tooltip } from '@mui/material';
import { GridActionsCellItem, type GridColDef } from '@mui/x-data-grid';
import { useMemo } from 'react';
import { fr } from '@/i18n/fr';
import { useDialogState } from '@/shared/lib/use-dialog-state';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { CrudDataGrid } from '@/shared/ui/CrudDataGrid';
import { actionsColumn, textColumn } from '@/shared/ui/columns';
import { EntityFormDialog } from '@/shared/ui/EntityFormDialog';
import { FormTextField } from '@/shared/ui/FormTextField';
import { PageHeader } from '@/shared/ui/PageHeader';
import { categories } from './api';

type Kind = 'create' | 'edit' | 'delete';
type Values = { name: string };

export function CategoryPage() {
  const dialog = useDialogState<Kind, Category>();
  const openDialog = dialog.open;
  const list = categories.useList();
  const create = categories.useCreate<Values>(fr.category.added);
  const update = categories.useUpdate<Values>(fr.category.updated);
  const remove = categories.useRemove(fr.category.deleted);

  const columns = useMemo<GridColDef<Category>[]>(
    () => [
      actionsColumn<Category>(({ row }) => [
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
      textColumn<Category>('id', fr.common.orderNumber, { maxWidth: 140 }),
      textColumn<Category>('name', fr.category.name, { flex: 3 }),
    ],
    [openDialog],
  );

  const formMode = dialog.kind === 'create' || dialog.kind === 'edit' ? dialog.kind : null;
  return (
    <>
      <PageHeader title={fr.category.title} />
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
        exportName={fr.category.title}
      />
      <EntityFormDialog
        mode={formMode}
        row={dialog.row}
        schema={categoryInputSchema}
        titles={{ create: fr.category.addTitle, edit: fr.category.editTitle }}
        emptyValues={() => ({ name: '' })}
        toValues={(row) => ({ name: row.name })}
        onSubmit={(values, mode, row) =>
          mode === 'edit' && row
            ? update.mutateAsync({ id: row.id, input: values })
            : create.mutateAsync(values)
        }
        onClose={dialog.close}
      >
        {(form) => <FormTextField form={form} name="name" label={fr.category.name} autoFocus />}
      </EntityFormDialog>
      <ConfirmDialog
        open={dialog.kind === 'delete'}
        title={fr.category.deleteTitle}
        message={fr.category.deleteConfirm(dialog.row?.name ?? '')}
        confirmLabel={fr.common.delete}
        busy={remove.isPending}
        onConfirm={() => dialog.row && remove.mutate(dialog.row.id, { onSuccess: dialog.close })}
        onClose={dialog.close}
      />
    </>
  );
}
