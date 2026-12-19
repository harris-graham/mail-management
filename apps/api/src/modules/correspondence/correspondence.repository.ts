import type { CorrespondenceInput, CorrespondenceListQuery } from '@mail/shared';
import { and, desc, eq, inArray } from 'drizzle-orm';
import type { Db } from '../../db/client';
import { categories, correspondences, users } from '../../db/schema';
import { distinctYears, inYear } from '../../lib/sql';

type Status = typeof correspondences.$inferSelect.status;

const columns = {
  id: correspondences.id,
  createdOn: correspondences.createdOn,
  receivedOn: correspondences.receivedOn,
  ministry: correspondences.ministry,
  service: correspondences.service,
  categoryId: correspondences.categoryId,
  categoryName: categories.name,
  analysis: correspondences.analysis,
  transmittalSlip: correspondences.transmittalSlip,
  status: correspondences.status,
  decisionOn: correspondences.decisionOn,
  approvedProject: correspondences.approvedProject,
  observation: correspondences.observation,
  userId: correspondences.userId,
  username: users.username,
};

const selectJoined = (db: Db) =>
  db
    .select(columns)
    .from(correspondences)
    .innerJoin(categories, eq(categories.id, correspondences.categoryId))
    .leftJoin(users, eq(users.id, correspondences.userId));

const statusCondition = (status: CorrespondenceListQuery['status']) => {
  if (status === undefined) return undefined;
  if (status === 'decided') return inArray(correspondences.status, ['approved', 'rejected']);
  return eq(correspondences.status, status);
};

export const correspondenceRepository = {
  list: (db: Db, query: CorrespondenceListQuery) =>
    selectJoined(db)
      .where(and(inYear(correspondences.receivedOn, query.year), statusCondition(query.status)))
      .orderBy(desc(correspondences.receivedOn), desc(correspondences.id)),

  years: (db: Db) => distinctYears(db, correspondences, correspondences.receivedOn),

  async findById(db: Db, id: number) {
    const [row] = await selectJoined(db).where(eq(correspondences.id, id));
    return row ?? null;
  },

  async insert(db: Db, input: CorrespondenceInput, userId: number) {
    const [row] = await db
      .insert(correspondences)
      .values({ ...input, userId })
      .returning({ id: correspondences.id });
    if (!row) throw new Error('Insert returned no row');
    return row.id;
  },

  async update(db: Db, id: number, input: CorrespondenceInput, userId: number) {
    const rows = await db
      .update(correspondences)
      .set({ ...input, userId })
      .where(eq(correspondences.id, id))
      .returning({ id: correspondences.id });
    return rows.length > 0;
  },

  /**
   * Moves a row to a new status only if it is currently in one of `from`. One atomic statement,
   * so two concurrent decisions cannot both succeed.
   */
  async transition(
    db: Db,
    id: number,
    from: Status[],
    changes: Partial<typeof correspondences.$inferInsert>,
  ) {
    const rows = await db
      .update(correspondences)
      .set(changes)
      .where(and(eq(correspondences.id, id), inArray(correspondences.status, from)))
      .returning({ id: correspondences.id });
    return rows.length > 0;
  },

  async remove(db: Db, id: number) {
    const rows = await db
      .delete(correspondences)
      .where(eq(correspondences.id, id))
      .returning({ id: correspondences.id });
    return rows.length > 0;
  },
};
