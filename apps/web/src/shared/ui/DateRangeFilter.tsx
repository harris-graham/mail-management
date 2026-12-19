import { Clear, FilterAlt } from '@mui/icons-material';
import { Button, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { useState } from 'react';
import { fr } from '@/i18n/fr';
import { notify } from '@/shared/lib/notify';

export interface DateRange {
  from: string;
  to: string;
}

interface Props {
  onApply: (range: DateRange) => void;
  onClear: () => void;
}

export function DateRangeFilter({ onApply, onClear }: Props) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const apply = () => {
    if (!from || !to || from > to) {
      notify(fr.common.invalidPeriod, 'warning');
      return;
    }
    onApply({ from, to });
  };

  const clear = () => {
    setFrom('');
    setTo('');
    onClear();
  };

  return (
    <Stack spacing={1}>
      <Typography variant="body2">{fr.common.filterTitle} :</Typography>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Typography>{fr.common.from}</Typography>
        <TextField
          type="date"
          variant="standard"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          slotProps={{ htmlInput: { 'aria-label': fr.common.from } }}
        />
        <Typography>{fr.common.to}</Typography>
        <TextField
          type="date"
          variant="standard"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          slotProps={{ htmlInput: { 'aria-label': fr.common.to } }}
        />
      </Stack>
      <Stack direction="row" spacing={1}>
        <Tooltip title={fr.common.filter}>
          <Button onClick={apply} variant="contained" color="info" aria-label={fr.common.filter}>
            <FilterAlt />
          </Button>
        </Tooltip>
        <Tooltip title={fr.common.cancel}>
          <Button onClick={clear} variant="contained" color="inherit" aria-label={fr.common.cancel}>
            <Clear />
          </Button>
        </Tooltip>
      </Stack>
    </Stack>
  );
}
