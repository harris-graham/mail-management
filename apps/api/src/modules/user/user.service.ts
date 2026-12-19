import type { CreateUserInput, UpdateUserInput } from '@mail/shared';
import type { Db } from '../../db/client';
import { conflict, notFound } from '../../lib/errors';
import { hashPassword } from '../../lib/password';
import { userRepository } from './user.repository';

const LAST_ADMIN = 'Impossible : il doit rester au moins un administrateur';

export const userService = {
  list: (db: Db) => userRepository.list(db),

  async create(db: Db, input: CreateUserInput) {
    const { password, ...rest } = input;
    return userRepository.insert(db, { ...rest, passwordHash: await hashPassword(password) });
  },

  update(db: Db, id: number, input: UpdateUserInput) {
    return db.transaction(async (tx) => {
      const current = await userRepository.findById(tx, id);
      if (!current) throw notFound('Utilisateur introuvable');
      if (current.role === 'admin' && input.role !== 'admin') {
        if ((await userRepository.countAdmins(tx)) <= 1) throw conflict(LAST_ADMIN);
      }
      const { password, ...rest } = input;
      const changes = password ? { ...rest, passwordHash: await hashPassword(password) } : rest;
      const updated = await userRepository.update(tx, id, changes);
      if (!updated) throw notFound('Utilisateur introuvable');
      return updated;
    });
  },

  remove(db: Db, id: number, actingUserId: number) {
    if (id === actingUserId) throw conflict('Vous ne pouvez pas supprimer votre propre compte');
    return db.transaction(async (tx) => {
      const current = await userRepository.findById(tx, id);
      if (!current) throw notFound('Utilisateur introuvable');
      if (current.role === 'admin' && (await userRepository.countAdmins(tx)) <= 1) {
        throw conflict(LAST_ADMIN);
      }
      await userRepository.remove(tx, id);
    });
  },
};
