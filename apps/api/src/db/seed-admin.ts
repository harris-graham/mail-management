import { z } from 'zod';
import { loadConfig } from '../config/env';
import { userService } from '../modules/user/user.service';
import { connect } from './client';

/**
 * Creates the first administrator. Reads ADMIN_EMPLOYEE_NUMBER, ADMIN_USERNAME and
 * ADMIN_PASSWORD from the environment so the password never appears in shell history.
 */
const input = z
  .object({
    ADMIN_EMPLOYEE_NUMBER: z.string().min(1),
    ADMIN_USERNAME: z.string().min(1),
    ADMIN_PASSWORD: z.string().min(8),
  })
  .parse(process.env);

const { db, close } = connect(loadConfig().DATABASE_URL);
try {
  const user = await userService.create(db, {
    employeeNumber: input.ADMIN_EMPLOYEE_NUMBER,
    username: input.ADMIN_USERNAME,
    password: input.ADMIN_PASSWORD,
    role: 'admin',
  });
  process.stdout.write(`Administrator created: ${user.employeeNumber} (${user.username})\n`);
} finally {
  await close();
}
