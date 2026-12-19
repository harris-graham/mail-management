import { MenuItem, TextField } from '@mui/material';
import { fr } from '@/i18n/fr';

interface Props {
  value: number;
  /** Years that have data; the current year is always offered too. */
  years: number[];
  onChange: (year: number) => void;
}

export const currentYear = () => new Date().getFullYear();

export function YearSelect({ value, years, onChange }: Props) {
  const options = [...new Set([...years, currentYear(), value])].sort((a, b) => b - a);
  return (
    <TextField
      select
      label={fr.common.year}
      variant="standard"
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      sx={{ width: 150 }}
    >
      {options.map((year) => (
        <MenuItem key={year} value={year}>
          {year}
        </MenuItem>
      ))}
    </TextField>
  );
}
