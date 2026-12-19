import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { type DefaultValues, type FieldValues, type UseFormReturn, useForm } from 'react-hook-form';
import type { z } from 'zod';
import { fr } from '@/i18n/fr';
import { FormDialog } from './FormDialog';

export type FormMode = 'create' | 'edit';

interface Props<S extends z.ZodType<FieldValues, FieldValues>, Row> {
  /** Null keeps the dialog closed. */
  mode: FormMode | null;
  /** The row being edited, as captured when the dialog opened. */
  row: Row | null;
  schema: S;
  titles: Record<FormMode, string>;
  /** Overrides the default "Ajouter"/"Modifier" button, for actions such as approving. */
  submit?: { label: string; color: 'primary' | 'warning' | 'success' | 'error' | 'info' };
  /** Values for a blank form. */
  emptyValues: () => DefaultValues<z.input<S>>;
  /** Values for editing an existing row (stored nulls become empty strings here). */
  toValues: (row: Row) => DefaultValues<z.input<S>>;
  /** Should reject on failure; the dialog then stays open so the user can correct and retry. */
  onSubmit: (values: z.output<S>, mode: FormMode, row: Row | null) => Promise<unknown>;
  onClose: () => void;
  children: (form: UseFormReturn<z.input<S>, unknown, z.output<S>>) => ReactNode;
}

type InnerProps<S extends z.ZodType<FieldValues, FieldValues>, Row> = Props<S, Row> & {
  mode: FormMode;
};

function Inner<S extends z.ZodType<FieldValues, FieldValues>, Row>({
  mode,
  row,
  schema,
  titles,
  submit: submitStyle,
  emptyValues,
  toValues,
  onSubmit,
  onClose,
  children,
}: InnerProps<S, Row>) {
  const form = useForm<z.input<S>, unknown, z.output<S>>({
    resolver: zodResolver(schema),
    defaultValues: mode === 'edit' && row ? toValues(row) : emptyValues(),
  });

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values, mode, row);
      onClose();
    } catch {
      // The failure message is already shown by the query client; keep the dialog open.
    }
  });

  return (
    <FormDialog
      open
      title={titles[mode]}
      submitLabel={submitStyle?.label ?? (mode === 'edit' ? fr.common.edit : fr.common.add)}
      submitColor={submitStyle?.color ?? (mode === 'edit' ? 'warning' : 'primary')}
      submitting={form.formState.isSubmitting}
      onClose={onClose}
      onSubmit={submit}
    >
      {children(form)}
    </FormDialog>
  );
}

/**
 * The create/edit dialog every entity page needs. The form is built from a Zod schema in
 * `@mail/shared`, so client and server validate identically. It mounts fresh each time the
 * dialog opens (so it always starts from the right values) and closes only after a successful save.
 */
export function EntityFormDialog<S extends z.ZodType<FieldValues, FieldValues>, Row>(
  props: Props<S, Row>,
) {
  if (props.mode === null) return null;
  return <Inner {...props} mode={props.mode} />;
}
