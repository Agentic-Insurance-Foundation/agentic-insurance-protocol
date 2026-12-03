import { sql } from "drizzle-orm";
import { bigint, check, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const partnerRequests = pgTable("partner_requests", {
  id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  firstName: text().notNull(),
  lastName: text().notNull(),
  title: text().notNull(),
  email: text().notNull(),
  company: text().notNull(),
  size: text().notNull(),
  type: text().notNull(),
  message: text(),
  contactName: text(),
  contactEmail: text(),
});

export const listingRequests = pgTable(
  "listing_requests",
  {
    id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    firstName: text().notNull(),
    lastName: text().notNull(),
    email: text().notNull(),
    company: text().notNull(),
    website: text().notNull(),
    server: text(),
    countries: text().array().notNull(),
    role: text().notNull(),
    registerNumbers: text(),
    message: text(),
    status: text().notNull().default("received"),
    answer: text(),
    answeredAt: timestamp({ withTimezone: true }),
  },
  (table) => [check("listing_requests_status", sql`${table.status} in ('received', 'listed', 'on_hold', 'refused')`)],
);
