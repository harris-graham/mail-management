import { eq } from 'drizzle-orm';
import type { Db } from '../../db/client';
import { categories } from '../../db/schema';

export const categoryRepository = {
  list: (db: Db) => db.select().from(categories).orderBy(categories.name),

  async findById(db: Db, id: number) {
    const [row] = await db.select().from(categories).where(eq(categories.id, id));
    return row ?? null;
  },

  async insert(db: Db, name: string) {
    const [row] = await db.insert(categories).values({ name }).returning();
    if (!row) throw new Error('Insert returned no row');
    return row;
  },

  async update(db: Db, id: number, name: string) {
    const [row] = await db
      .update(categories)
      .set({ name })
      .where(eq(categories.id, id))
      .returning();
    return row ?? null;
  },

  async remove(db: Db, id: number) {
    const rows = await db.delete(categories).where(eq(categories.id, id)).returning();
    return rows.length > 0;
  },
};
