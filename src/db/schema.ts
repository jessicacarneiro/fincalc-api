import { sql } from "drizzle-orm";
import {
  char,
  check,
  date,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Credit card debt records.
 *
 * Monetary values are stored as integer cents and interest rates as basis
 * points (1 bps = 0.01%) so the database never holds floating point money.
 * The HTTP layer accepts and returns decimal values.
 */
export const creditCardDebts = pgTable(
  "credit_card_debts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    issuer: text("issuer").notNull(),
    currency: char("currency", { length: 3 }).notNull().default("BRL"),
    currentBalanceCents: integer("current_balance_cents").notNull(),
    creditLimitCents: integer("credit_limit_cents").notNull(),
    aprBps: integer("apr_bps").notNull(),
    minimumPaymentCents: integer("minimum_payment_cents").notNull(),
    dueDate: date("due_date", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "credit_card_debts_current_balance_non_negative",
      sql`${table.currentBalanceCents} >= 0`,
    ),
    check(
      "credit_card_debts_credit_limit_non_negative",
      sql`${table.creditLimitCents} >= 0`,
    ),
    check(
      "credit_card_debts_apr_bps_range",
      sql`${table.aprBps} >= 0 AND ${table.aprBps} <= 100000`,
    ),
    check(
      "credit_card_debts_minimum_payment_non_negative",
      sql`${table.minimumPaymentCents} >= 0`,
    ),
  ],
);

export type CreditCardDebt = typeof creditCardDebts.$inferSelect;
export type NewCreditCardDebt = typeof creditCardDebts.$inferInsert;

/**
 * Investment records.
 *
 * Amounts are stored as integer cents and interest rates as basis points
 * (1 bps = 0.01%). The rate period records whether the rate compounds monthly
 * or yearly. The HTTP layer accepts and returns decimal values.
 */
export const investments = pgTable(
  "investments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    type: text("type").notNull(),
    currency: char("currency", { length: 3 }).notNull().default("BRL"),
    amountInvestedCents: integer("amount_invested_cents").notNull(),
    interestRateBps: integer("interest_rate_bps").notNull(),
    interestRatePeriod: text("interest_rate_period")
      .$type<"monthly" | "yearly">()
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "investments_amount_invested_non_negative",
      sql`${table.amountInvestedCents} >= 0`,
    ),
    check(
      "investments_interest_rate_bps_range",
      sql`${table.interestRateBps} >= 0 AND ${table.interestRateBps} <= 100000`,
    ),
    check(
      "investments_interest_rate_period_valid",
      sql`${table.interestRatePeriod} IN ('monthly', 'yearly')`,
    ),
  ],
);

export type Investment = typeof investments.$inferSelect;
export type NewInvestment = typeof investments.$inferInsert;
