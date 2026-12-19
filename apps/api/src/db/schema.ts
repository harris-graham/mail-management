import { sql } from 'drizzle-orm';
import { date, integer, pgEnum, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const roleEnum = pgEnum('role', ['admin', 'normal']);
export const correspondenceStatusEnum = pgEnum('correspondence_status', [
  'pending',
  'approved',
  'rejected',
]);

const createdAt = timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updatedAt = timestamp('updated_at', { withTimezone: true })
  .notNull()
  .defaultNow()
  .$onUpdate(() => sql`now()`);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  employeeNumber: text('employee_number').notNull().unique(),
  username: text('username').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: roleEnum('role').notNull().default('normal'),
  createdAt,
});

/** `id` is the SHA-256 of the session token held in the cookie, never the token itself. */
export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
});

export const correspondences = pgTable('correspondences', {
  id: serial('id').primaryKey(),
  createdOn: date('created_on', { mode: 'string' }),
  receivedOn: date('received_on', { mode: 'string' }).notNull(),
  decisionOn: date('decision_on', { mode: 'string' }),
  ministry: text('ministry'),
  service: text('service'),
  categoryId: integer('category_id')
    .notNull()
    .references(() => categories.id, { onDelete: 'restrict' }),
  analysis: text('analysis'),
  transmittalSlip: text('transmittal_slip'),
  status: correspondenceStatusEnum('status').notNull().default('pending'),
  approvedProject: text('approved_project'),
  observation: text('observation'),
  userId: integer('user_id').references(() => users.id, { onDelete: 'restrict' }),
  createdAt,
  updatedAt,
});

export const consultations = pgTable('consultations', {
  id: serial('id').primaryKey(),
  arrivedOn: date('arrived_on', { mode: 'string' }).notNull(),
  description: text('description').notNull(),
  origin: text('origin').notNull(),
  postedOn: date('posted_on', { mode: 'string' }).notNull(),
  bidDeadline: date('bid_deadline', { mode: 'string' }).notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'restrict' }),
  createdAt,
  updatedAt,
});

export const defRequests = pgTable('def_requests', {
  id: serial('id').primaryKey(),
  createdOn: date('created_on', { mode: 'string' }),
  receivedOn: date('received_on', { mode: 'string' }).notNull(),
  ministry: text('ministry'),
  service: text('service'),
  nature: text('nature').notNull(),
  transmittalSlip: text('transmittal_slip'),
  observation: text('observation'),
  userId: integer('user_id').references(() => users.id, { onDelete: 'restrict' }),
  createdAt,
  updatedAt,
});
