import type { MonthlyCount, StatsEntity } from '@mail/shared';
import type { Db } from '../../db/client';
import {
  addMonths,
  monthKey,
  startOfMonth,
  startOfQuarter,
  startOfYear,
  toIsoDate,
} from '../../lib/dates';
import { statsRepository } from './stats.repository';

const MONTHS_SHOWN = 12;

export const statsService = {
  summary(db: Db, entity: StatsEntity, now = new Date()) {
    const quarterStart = startOfQuarter(now);
    const yearStart = startOfYear(now);
    return statsRepository.summary(db, entity, {
      today: toIsoDate(now),
      monthStart: toIsoDate(startOfMonth(now)),
      nextMonthStart: toIsoDate(addMonths(now, 1)),
      quarterStart: toIsoDate(quarterStart),
      nextQuarterStart: toIsoDate(addMonths(quarterStart, 3)),
      yearStart: toIsoDate(yearStart),
      nextYearStart: toIsoDate(addMonths(yearStart, 12)),
    });
  },

  /** The last 12 months, oldest first, with zero for months that have no items. */
  async monthly(db: Db, entity: StatsEntity, now = new Date()): Promise<MonthlyCount[]> {
    const first = addMonths(now, -(MONTHS_SHOWN - 1));
    const found = await statsRepository.monthlyCounts(db, entity, toIsoDate(first));
    const counts = new Map(found.map((row) => [row.month, row.count]));
    return Array.from({ length: MONTHS_SHOWN }, (_, i) => {
      const month = monthKey(addMonths(first, i));
      return { month, count: counts.get(month) ?? 0 };
    });
  },
};
