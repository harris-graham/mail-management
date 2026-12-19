import { categoryInputSchema } from '@mail/shared';
import { Add } from '@mui/icons-material';
import { Autocomplete, Button, Stack, TextField, Tooltip } from '@mui/material';
import { useState } from 'react';
import { fr } from '@/i18n/fr';
import { EntityFormDialog } from '@/shared/ui/EntityFormDialog';
import { FormTextField } from '@/shared/ui/FormTextField';
import { categories } from '../category/api';

interface Props {
  /** 0 means "none chosen yet". */
  value: number;
  onChange: (categoryId: number) => void;
  error?: string;
}

/** Category picker with an inline "add a nature" shortcut, as the correspondence form needs. */
export function CategoryField({ value, onChange, error }: Props) {
  const list = categories.useList().data ?? [];
  const create = categories.useCreate<{ name: string }>(fr.category.added);
  const [adding, setAdding] = useState(false);

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-end' }}>
      <Autocomplete
        fullWidth
        options={list}
        value={list.find((category) => category.id === value) ?? null}
        getOptionLabel={(category) => category.name}
        onChange={(_event, category) => onChange(category?.id ?? 0)}
        renderInput={(params) => (
          <TextField
            {...params}
            label={fr.correspondence.category}
            variant="standard"
            error={Boolean(error)}
            helperText={error}
          />
        )}
      />
      <Tooltip title={fr.correspondence.addCategory}>
        <Button
          variant="contained"
          aria-label={fr.correspondence.addCategory}
          onClick={() => setAdding(true)}
        >
          <Add />
        </Button>
      </Tooltip>
      <EntityFormDialog
        mode={adding ? 'create' : null}
        row={null}
        schema={categoryInputSchema}
        titles={{ create: fr.category.addTitle, edit: fr.category.editTitle }}
        emptyValues={() => ({ name: '' })}
        toValues={() => ({ name: '' })}
        onSubmit={async (values) => {
          const created = await create.mutateAsync(values);
          onChange(created.id);
        }}
        onClose={() => setAdding(false)}
      >
        {(form) => <FormTextField form={form} name="name" label={fr.category.name} autoFocus />}
      </EntityFormDialog>
    </Stack>
  );
}
