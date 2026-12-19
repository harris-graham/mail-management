import { createUserSchema, type User } from '@mail/shared';
import { Add, Delete, Edit } from '@mui/icons-material';
import { Button, MenuItem, TextField, Tooltip } from '@mui/material';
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
import { users } from './api';
import { editUserFormSchema } from './schemas';

type Kind = 'create' | 'edit' | 'delete';
type Values = {
  employeeNumber: string;
  username: string;
  password: string;
  role: 'admin' | 'normal';
};
/** What is sent: the password is left out when blank, which on edit means "keep the current one". */
type UserInput = Omit<Values, 'password'> & { password?: string };

const emptyValues = (): Values => ({
  employeeNumber: '',
  username: '',
  password: '',
  role: 'normal',
});
const toValues = (row: User): Values => ({
  employeeNumber: row.employeeNumber,
  username: row.username,
  password: '',
  role: row.role,
});

export function UserPage() {
  const dialog = useDialogState<Kind, User>();
  const openDialog = dialog.open;
  const list = users.useList();
  const create = users.useCreate<UserInput>(fr.user.added);
  const update = users.useUpdate<UserInput>(fr.user.updated);
  const remove = users.useRemove(fr.user.deleted);

  const columns = useMemo<GridColDef<User>[]>(
    () => [
      actionsColumn<User>(({ row }) => [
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
      textColumn<User>('employeeNumber', fr.user.employeeNumber),
      textColumn<User>('username', fr.user.username, { flex: 2 }),
      textColumn<User>('role', fr.user.role, {
        valueFormatter: (value: User['role']) => fr.user.roles[value],
      }),
    ],
    [openDialog],
  );

  const mode = dialog.kind === 'create' || dialog.kind === 'edit' ? dialog.kind : null;
  // Creating needs a password; editing may leave it empty to keep the current one.
  const schema = mode === 'edit' ? editUserFormSchema : createUserSchema;

  return (
    <>
      <PageHeader title={fr.user.title} />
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
        exportName={fr.user.title}
      />
      <EntityFormDialog
        mode={mode}
        row={dialog.row}
        schema={schema}
        titles={{ create: fr.user.addTitle, edit: fr.user.editTitle }}
        emptyValues={emptyValues}
        toValues={toValues}
        onSubmit={(values, formMode, row) => {
          const { password, ...rest } = values;
          const input: UserInput = password ? { ...rest, password } : rest;
          return formMode === 'edit' && row
            ? update.mutateAsync({ id: row.id, input })
            : create.mutateAsync(input);
        }}
        onClose={dialog.close}
      >
        {(form) => (
          <>
            <FormTextField
              form={form}
              name="employeeNumber"
              label={fr.user.employeeNumber}
              autoFocus
            />
            <FormTextField form={form} name="username" label={fr.user.username} />
            <FormTextField
              form={form}
              name="password"
              label={fr.user.password}
              type="password"
              helperText={mode === 'edit' ? fr.user.passwordKeep : undefined}
            />
            <TextField
              select
              label={fr.user.role}
              variant="standard"
              fullWidth
              {...form.register('role')}
              value={form.watch('role')}
            >
              <MenuItem value="normal">{fr.user.roles.normal}</MenuItem>
              <MenuItem value="admin">{fr.user.roles.admin}</MenuItem>
            </TextField>
          </>
        )}
      </EntityFormDialog>
      <ConfirmDialog
        open={dialog.kind === 'delete'}
        title={fr.user.deleteTitle}
        message={fr.user.deleteConfirm(dialog.row?.username ?? '')}
        confirmLabel={fr.common.delete}
        busy={remove.isPending}
        onConfirm={() => dialog.row && remove.mutate(dialog.row.id, { onSuccess: dialog.close })}
        onClose={dialog.close}
      />
    </>
  );
}
