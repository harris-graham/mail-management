import type { ClearDefRequestInput, DefRequest, DefRequestInput } from '@mail/shared';
import type { Db } from '../../db/client';
import { notFound } from '../../lib/errors';
import { defRequestRepository as repo } from './def-request.repository';

const NOT_FOUND = 'DEF introuvable';

async function getOrThrow(db: Db, id: number): Promise<DefRequest> {
  const row = await repo.findById(db, id);
  if (!row) throw notFound(NOT_FOUND);
  return row;
}

export const defRequestService = {
  list: (db: Db, year: number | undefined) => repo.list(db, year),
  years: (db: Db) => repo.years(db),

  async create(db: Db, input: DefRequestInput, userId: number) {
    return getOrThrow(db, await repo.insert(db, input, userId));
  },

  async update(db: Db, id: number, input: DefRequestInput, userId: number) {
    if (!(await repo.update(db, id, input, userId))) throw notFound(NOT_FOUND);
    return getOrThrow(db, id);
  },

  /** "Dégagement": records the observation that closes the DEF. */
  async clear(db: Db, id: number, input: ClearDefRequestInput, userId: number) {
    if (!(await repo.setObservation(db, id, input, userId))) throw notFound(NOT_FOUND);
    return getOrThrow(db, id);
  },

  async remove(db: Db, id: number) {
    if (!(await repo.remove(db, id))) throw notFound(NOT_FOUND);
  },
};
