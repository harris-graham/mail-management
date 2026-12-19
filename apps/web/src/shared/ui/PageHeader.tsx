import { Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';

interface Props {
  title: string;
  left?: ReactNode;
  right?: ReactNode;
}

/** Title in the middle, optional controls on each side (filters on the left, year on the right). */
export function PageHeader({ title, left, right }: Props) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: '1fr auto 1fr',
        alignItems: 'start',
        mb: 2,
        gap: 2,
      }}
    >
      <Box>{left}</Box>
      <Typography variant="h5" component="h1" align="center" sx={{ fontWeight: 600 }}>
        {title}
      </Typography>
      <Box sx={{ justifySelf: 'end' }}>{right}</Box>
    </Box>
  );
}
