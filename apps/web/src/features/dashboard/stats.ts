import { monthlyCountSchema, type StatsEntity, statsSummarySchema } from '@mail/shared';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { request, withQuery } from '@/shared/lib/api-client';

export const useStatsSummary = (entity: StatsEntity) =>
  useQuery({
    queryKey: ['stats', 'summary', entity],
    queryFn: () => request(statsSummarySchema, 'GET', withQuery('/api/stats/summary', { entity })),
  });

export const useStatsMonthly = (entity: StatsEntity) =>
  useQuery({
    queryKey: ['stats', 'monthly', entity],
    queryFn: () =>
      request(z.array(monthlyCountSchema), 'GET', withQuery('/api/stats/monthly', { entity })),
  });
