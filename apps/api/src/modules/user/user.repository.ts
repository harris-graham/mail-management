import { count, eq } from 'drizzle-orm';
import type { Db } from '../../db/client';
import { users } from '../../db/schema';

/** The only user columns that may ever be returned to a client. */
const publicColumns = {
  id: users.id,
  employeeNumber: users.employeeNumber,
  username: users.username,
  role: users.role,
};

type NewUser = Pick<
  typeof users.$inferInsert,
  'employeeNumber' | 'username' | 'passwordHash' | 'role'
>;
type UserChanges = Partial<NewUser>;

export const userRepository = {
  list: (db: Db) => db.select(publicColumns).from(users).orderBy(users.employeeNumber),

  async findById(db: Db, id: number) {
    const [row] = await db.select(publicColumns).from(users).where(eq(users.id, id));
    return row ?? null;
  },

  async findCredentials(db: Db, employeeNumber: string) {
    const [row] = await db
      .select({ ...publicColumns, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.employeeNumber, employeeNumber));
    return row ?? null;
  },

  async insert(db: Db, values: NewUser) {
    const [row] = await db.insert(users).values(values).returning(publicColumns);
    if (!row) throw new Error('Insert returned no row');
    return row;
  },

  async update(db: Db, id: number, changes: UserChanges) {
    const [row] = await db
      .update(users)
      .set(changes)
      .where(eq(users.id, id))
      .returning(publicColumns);
    return row ?? null;
  },

  async remove(db: Db, id: number) {
    const rows = await db.delete(users).where(eq(users.id, id)).returning({ id: users.id });
    return rows.length > 0;
  },

  async countAdmins(db: Db) {
    const [row] = await db.select({ value: count() }).from(users).where(eq(users.role, 'admin'));
    return row?.value ?? 0;
  },
};
