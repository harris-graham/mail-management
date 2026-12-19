import type { LoginInput, User } from '@mail/shared';
import type { Db } from '../../db/client';
import { unauthorized } from '../../lib/errors';
import { getDummyHash, verifyPassword } from '../../lib/password';
import { userRepository } from '../user/user.repository';
import { startSession } from './session.service';

export async function login(
  db: Db,
  { employeeNumber, password }: LoginInput,
): Promise<{ token: string; user: User }> {
  const account = await userRepository.findCredentials(db, employeeNumber);
  // Always run one verification so unknown accounts cost the same as wrong passwords.
  const valid = await verifyPassword(account?.passwordHash ?? (await getDummyHash()), password);
  if (!account || !valid) throw unauthorized('Informations d’identification invalides');

  const { passwordHash: _omit, ...user } = account;
  return { token: await startSession(db, user.id), user };
}
