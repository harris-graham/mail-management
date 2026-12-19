import type { MonthlyCount, StatsEntity, StatsSummary } from '@mail/shared';
import { gte, sql } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Db } from '../../db/client';
import { consultations, correspondences, defRequests } from '../../db/schema';

interface Source {
  table: PgTable;
  /** The date that decides which period an item counts in. */
  date: PgColumn;
}

const sources: Record<StatsEntity, Source> = {
  correspondence: { table: correspondences, date: correspondences.receivedOn },
  consultation: { table: consultations, date: consultations.arrivedOn },
  def: { table: defRequests, date: defRequests.receivedOn },
};

export interface SummaryBoundaries {
  today: string;
  monthStart: string;
  nextMonthStart: string;
  quarterStart: string;
  nextQuarterStart: string;
  yearStart: string;
  nextYearStart: string;
}

export const statsRepository = {
  async summary(db: Db, entity: StatsEntity, b: SummaryBoundaries): Promise<StatsSummary> {
    const { table, date } = sources[entity];
    const between = (from: string, to: string) =>
      sql<number>`(count(*) filter (where ${date} >= ${from} and ${date} < ${to}))::int`;
    const [row] = await db
      .select({
        today: sql<number>`(count(*) filter (where ${date} = ${b.today}))::int`,
        month: between(b.monthStart, b.nextMonthStart),
        quarter: between(b.quarterStart, b.nextQuarterStart),
        year: between(b.yearStart, b.nextYearStart),
      })
      .from(table);
    return row ?? { today: 0, month: 0, quarter: 0, year: 0 };
  },

  /** Counts per `YYYY-MM` for months on or after `fromDate`; months with no items are absent. */
  async monthlyCounts(db: Db, entity: StatsEntity, fromDate: string): Promise<MonthlyCount[]> {
    const { table, date } = sources[entity];
    const month = sql<string>`to_char(${date}, 'YYYY-MM')`;
    return db
      .select({ month, count: sql<number>`count(*)::int` })
      .from(table)
      .where(gte(date, fromDate))
      .groupBy(month)
      .orderBy(month);
  },
};
