import type { Consultation, ConsultationInput } from '@mail/shared';
import type { Db } from '../../db/client';
import { notFound } from '../../lib/errors';
import { consultationRepository as repo } from './consultation.repository';

const NOT_FOUND = 'Consultation introuvable';

async function getOrThrow(db: Db, id: number): Promise<Consultation> {
  const row = await repo.findById(db, id);
  if (!row) throw notFound(NOT_FOUND);
  return row;
}

export const consultationService = {
  list: (db: Db, year: number | undefined) => repo.list(db, year),
  years: (db: Db) => repo.years(db),

  async create(db: Db, input: ConsultationInput, userId: number) {
    return getOrThrow(db, await repo.insert(db, input, userId));
  },

  async update(db: Db, id: number, input: ConsultationInput, userId: number) {
    if (!(await repo.update(db, id, input, userId))) throw notFound(NOT_FOUND);
    return getOrThrow(db, id);
  },

  async remove(db: Db, id: number) {
    if (!(await repo.remove(db, id))) throw notFound(NOT_FOUND);
  },
};
