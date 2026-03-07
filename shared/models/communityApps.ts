import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./auth";

export const communityApps = pgTable("community_apps", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  originalAppId: varchar("original_app_id").notNull(),
  userId: varchar("user_id").notNull().references(() => users.id),
  authorName: text("author_name").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  code: text("code").notNull(),
  slug: varchar("slug").notNull().unique(),
  category: text("category"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCommunityAppSchema = createInsertSchema(communityApps).omit({
  id: true,
  createdAt: true,
});

export type InsertCommunityApp = z.infer<typeof insertCommunityAppSchema>;
export type CommunityApp = typeof communityApps.$inferSelect;
