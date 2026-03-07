import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./auth";

export const CATEGORIES = [
  "Creative",
  "STEM",
  "Languages",
  "English",
  "Humanities",
  "Computing",
  "Music",
  "Other",
] as const;

export const microApps = pgTable("micro_apps", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  description: text("description"),
  code: text("code").notNull(),
  slug: varchar("slug").notNull().unique(),
  isPublic: boolean("is_public").notNull().default(false),
  category: text("category"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertMicroAppSchema = createInsertSchema(microApps).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertMicroApp = z.infer<typeof insertMicroAppSchema>;
export type MicroApp = typeof microApps.$inferSelect;
