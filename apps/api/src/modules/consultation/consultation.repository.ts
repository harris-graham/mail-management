import type { ConsultationInput } from '@mail/shared';
import { desc, eq } from 'drizzle-orm';
import type { Db } from '../../db/client';
import { consultations, users } from '../../db/schema';
import { distinctYears, inYear } from '../../lib/sql';

const columns = {
  id: consultations.id,
  arrivedOn: consultations.arrivedOn,
  description: consultations.description,
  origin: consultations.origin,
  postedOn: consultations.postedOn,
  bidDeadline: consultations.bidDeadline,
  userId: consultations.userId,
  username: users.username,
};

const selectJoined = (db: Db) =>
  db.select(columns).from(consultations).leftJoin(users, eq(users.id, consultations.userId));

export const consultationRepository = {
  list: (db: Db, year: number | undefined) =>
    selectJoined(db)
      .where(inYear(consultations.arrivedOn, year))
      .orderBy(desc(consultations.arrivedOn), desc(consultations.id)),

  years: (db: Db) => distinctYears(db, consultations, consultations.arrivedOn),

  async findById(db: Db, id: number) {
    const [row] = await selectJoined(db).where(eq(consultations.id, id));
    return row ?? null;
  },

  async insert(db: Db, input: ConsultationInput, userId: number) {
    const [row] = await db
      .insert(consultations)
      .values({ ...input, userId })
      .returning({ id: consultations.id });
    if (!row) throw new Error('Insert returned no row');
    return row.id;
  },

  async update(db: Db, id: number, input: ConsultationInput, userId: number) {
    const rows = await db
      .update(consultations)
      .set({ ...input, userId })
      .where(eq(consultations.id, id))
      .returning({ id: consultations.id });
    return rows.length > 0;
  },

  async remove(db: Db, id: number) {
    const rows = await db
      .delete(consultations)
      .where(eq(consultations.id, id))
      .returning({ id: consultations.id });
    return rows.length > 0;
  },
};
