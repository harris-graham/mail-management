import type { StatsEntity } from '@mail/shared';
import { Box, Card, CardContent, Grid, Typography } from '@mui/material';
import { BarChart } from '@mui/x-charts/BarChart';
import { fr } from '@/i18n/fr';
import { formatMonth } from '@/shared/lib/format';
import { useStatsMonthly, useStatsSummary } from './stats';

interface Props {
  entity: StatsEntity;
  title: string;
  /** What the bars count, e.g. "correspondance". */
  unit: string;
  /** Whether to show the quarter and year counters (only correspondences have them). */
  full?: boolean;
}

function Counter({ label, value }: { label: string; value: number | undefined }) {
  return (
    <Box>
      <Typography variant="subtitle1">{label}</Typography>
      <Typography variant="h3" component="p" data-testid={`counter-${label}`}>
        {value ?? '–'}
      </Typography>
    </Box>
  );
}

export function StatsSection({ entity, title, unit, full = false }: Props) {
  const summary = useStatsSummary(entity).data;
  const monthly = useStatsMonthly(entity).data ?? [];
  const dataset = monthly.map((m) => ({ label: formatMonth(m.month), count: m.count }));

  return (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant="h6" component="h2" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        <Grid container spacing={2} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Grid container spacing={2}>
              <Grid size={6}>
                <Counter label={fr.dashboard.today} value={summary?.today} />
              </Grid>
              <Grid size={6}>
                <Counter label={fr.dashboard.month} value={summary?.month} />
              </Grid>
              {full && (
                <>
                  <Grid size={6}>
                    <Counter label={fr.dashboard.quarter} value={summary?.quarter} />
                  </Grid>
                  <Grid size={6}>
                    <Counter label={fr.dashboard.year} value={summary?.year} />
                  </Grid>
                </>
              )}
            </Grid>
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <BarChart
              dataset={dataset}
              xAxis={[{ scaleType: 'band', dataKey: 'label' }]}
              series={[{ dataKey: 'count', label: fr.dashboard.countOf(unit), color: '#1976d2' }]}
              height={300}
            />
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
}
