import { TextField, type TextFieldProps } from '@mui/material';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

type Props<T extends FieldValues> = {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: string;
  type?: 'text' | 'date' | 'password';
} & Pick<TextFieldProps, 'multiline' | 'autoFocus' | 'helperText' | 'slotProps'>;

/** A labelled field wired to react-hook-form that shows its validation message. */
export function FormTextField<T extends FieldValues>({
  form,
  name,
  label,
  type = 'text',
  helperText,
  ...rest
}: Props<T>) {
  const error = form.getFieldState(name, form.formState).error;
  return (
    <TextField
      {...rest}
      {...form.register(name)}
      type={type}
      label={label}
      variant="standard"
      fullWidth
      error={Boolean(error)}
      helperText={error?.message ?? helperText}
      // A date input shows its format placeholder, which would overlap an unshrunk label.
      slotProps={type === 'date' ? { inputLabel: { shrink: true } } : rest.slotProps}
    />
  );
}
