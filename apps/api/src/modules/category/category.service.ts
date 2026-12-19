import type { CategoryInput } from '@mail/shared';
import type { Db } from '../../db/client';
import { conflict, notFound, PG_UNIQUE_VIOLATION, pgErrorCode } from '../../lib/errors';
import { categoryRepository } from './category.repository';

const ALREADY_EXISTS = 'Cette nature existe déjà';

async function translateDuplicate<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    if (pgErrorCode(err) === PG_UNIQUE_VIOLATION) throw conflict(ALREADY_EXISTS);
    throw err;
  }
}

export const categoryService = {
  list: (db: Db) => categoryRepository.list(db),

  create: (db: Db, { name }: CategoryInput) =>
    translateDuplicate(() => categoryRepository.insert(db, name)),

  async update(db: Db, id: number, { name }: CategoryInput) {
    const updated = await translateDuplicate(() => categoryRepository.update(db, id, name));
    if (!updated) throw notFound('Nature introuvable');
    return updated;
  },

  async remove(db: Db, id: number) {
    if (!(await categoryRepository.remove(db, id))) throw notFound('Nature introuvable');
  },
};
