import { and, desc, gte, lte, sql } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Db } from '../db/client';

/** Condition limiting a date column to one calendar year; `undefined` (no filter) when no year. */
export const inYear = (column: PgColumn, year: number | undefined) =>
  year === undefined ? undefined : and(gte(column, `${year}-01-01`), lte(column, `${year}-12-31`));

/** Years that have at least one row, newest first. Feeds the year selectors. */
export async function distinctYears(db: Db, table: PgTable, column: PgColumn): Promise<number[]> {
  const year = sql<number>`extract(year from ${column})::int`;
  const rows = await db.selectDistinct({ year }).from(table).orderBy(desc(year));
  return rows.map((row) => row.year);
}
