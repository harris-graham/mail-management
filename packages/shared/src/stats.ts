import { z } from 'zod';

export const statsEntitySchema = z.enum(['correspondence', 'consultation', 'def']);
export type StatsEntity = z.infer<typeof statsEntitySchema>;

export const statsQuerySchema = z.object({ entity: statsEntitySchema });

export const statsSummarySchema = z.object({
  today: z.number().int(),
  month: z.number().int(),
  quarter: z.number().int(),
  year: z.number().int(),
});
export type StatsSummary = z.infer<typeof statsSummarySchema>;

/** One bar of the monthly chart; `month` is `YYYY-MM`, ordered oldest to newest. */
export const monthlyCountSchema = z.object({ month: z.string(), count: z.number().int() });
export type MonthlyCount = z.infer<typeof monthlyCountSchema>;
