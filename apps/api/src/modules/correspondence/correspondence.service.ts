import type {
  ApproveInput,
  Correspondence,
  CorrespondenceInput,
  CorrespondenceListQuery,
  RejectInput,
} from '@mail/shared';
import type { Db } from '../../db/client';
import { badRequest, conflict, notFound } from '../../lib/errors';
import { categoryRepository } from '../category/category.repository';
import { correspondenceRepository as repo } from './correspondence.repository';

const NOT_FOUND = 'Correspondance introuvable';

async function getOrThrow(db: Db, id: number): Promise<Correspondence> {
  const row = await repo.findById(db, id);
  if (!row) throw notFound(NOT_FOUND);
  return row;
}

/** Distinguishes "no such row" from "row exists but is in the wrong state". */
async function explainFailedTransition(db: Db, id: number, message: string): Promise<never> {
  if (!(await repo.findById(db, id))) throw notFound(NOT_FOUND);
  throw conflict(message);
}

async function assertCategoryExists(db: Db, categoryId: number) {
  if (!(await categoryRepository.findById(db, categoryId))) throw badRequest('Nature inconnue');
}

export const correspondenceService = {
  list: (db: Db, query: CorrespondenceListQuery) => repo.list(db, query),
  years: (db: Db) => repo.years(db),

  async create(db: Db, input: CorrespondenceInput, userId: number) {
    await assertCategoryExists(db, input.categoryId);
    return getOrThrow(db, await repo.insert(db, input, userId));
  },

  async update(db: Db, id: number, input: CorrespondenceInput, userId: number) {
    await assertCategoryExists(db, input.categoryId);
    if (!(await repo.update(db, id, input, userId))) throw notFound(NOT_FOUND);
    return getOrThrow(db, id);
  },

  async approve(db: Db, id: number, input: ApproveInput, userId: number) {
    const done = await repo.transition(db, id, ['pending'], {
      status: 'approved',
      decisionOn: input.decisionOn,
      approvedProject: input.approvedProject,
      userId,
    });
    if (!done) await explainFailedTransition(db, id, 'Cette correspondance a déjà été traitée');
    return getOrThrow(db, id);
  },

  async reject(db: Db, id: number, input: RejectInput, userId: number) {
    const done = await repo.transition(db, id, ['pending'], {
      status: 'rejected',
      observation: input.observation,
      userId,
    });
    if (!done) await explainFailedTransition(db, id, 'Cette correspondance a déjà été traitée');
    return getOrThrow(db, id);
  },

  /** Puts a decided correspondence back in the pending list, clearing its decision. */
  async restore(db: Db, id: number, userId: number) {
    const done = await repo.transition(db, id, ['approved', 'rejected'], {
      status: 'pending',
      decisionOn: null,
      approvedProject: null,
      observation: null,
      userId,
    });
    if (!done) await explainFailedTransition(db, id, 'Cette correspondance est déjà en attente');
    return getOrThrow(db, id);
  },

  async remove(db: Db, id: number) {
    if (!(await repo.remove(db, id))) throw notFound(NOT_FOUND);
  },
};
