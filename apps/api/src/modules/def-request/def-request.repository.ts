import type { ClearDefRequestInput, DefRequestInput } from '@mail/shared';
import { desc, eq } from 'drizzle-orm';
import type { Db } from '../../db/client';
import { defRequests, users } from '../../db/schema';
import { distinctYears, inYear } from '../../lib/sql';

const columns = {
  id: defRequests.id,
  createdOn: defRequests.createdOn,
  receivedOn: defRequests.receivedOn,
  ministry: defRequests.ministry,
  service: defRequests.service,
  nature: defRequests.nature,
  transmittalSlip: defRequests.transmittalSlip,
  observation: defRequests.observation,
  userId: defRequests.userId,
  username: users.username,
};

const selectJoined = (db: Db) =>
  db.select(columns).from(defRequests).leftJoin(users, eq(users.id, defRequests.userId));

export const defRequestRepository = {
  list: (db: Db, year: number | undefined) =>
    selectJoined(db)
      .where(inYear(defRequests.receivedOn, year))
      .orderBy(desc(defRequests.receivedOn), desc(defRequests.id)),

  years: (db: Db) => distinctYears(db, defRequests, defRequests.receivedOn),

  async findById(db: Db, id: number) {
    const [row] = await selectJoined(db).where(eq(defRequests.id, id));
    return row ?? null;
  },

  async insert(db: Db, input: DefRequestInput, userId: number) {
    const [row] = await db
      .insert(defRequests)
      .values({ ...input, userId })
      .returning({ id: defRequests.id });
    if (!row) throw new Error('Insert returned no row');
    return row.id;
  },

  async update(db: Db, id: number, input: DefRequestInput, userId: number) {
    const rows = await db
      .update(defRequests)
      .set({ ...input, userId })
      .where(eq(defRequests.id, id))
      .returning({ id: defRequests.id });
    return rows.length > 0;
  },

  async setObservation(db: Db, id: number, { observation }: ClearDefRequestInput, userId: number) {
    const rows = await db
      .update(defRequests)
      .set({ observation, userId })
      .where(eq(defRequests.id, id))
      .returning({ id: defRequests.id });
    return rows.length > 0;
  },

  async remove(db: Db, id: number) {
    const rows = await db
      .delete(defRequests)
      .where(eq(defRequests.id, id))
      .returning({ id: defRequests.id });
    return rows.length > 0;
  },
};
