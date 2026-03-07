import { eq, desc, and, or } from "drizzle-orm";
import { db } from "./db";
import { microApps, type InsertMicroApp, type MicroApp, communityApps, type InsertCommunityApp, type CommunityApp } from "@shared/schema";

export interface IStorage {
  getMicroAppsByUser(userId: string): Promise<MicroApp[]>;
  getMicroAppById(id: string): Promise<MicroApp | undefined>;
  getMicroAppBySlug(slug: string): Promise<MicroApp | undefined>;
  createMicroApp(userId: string, data: InsertMicroApp): Promise<MicroApp>;
  updateMicroApp(id: string, userId: string, data: Partial<InsertMicroApp>): Promise<MicroApp | undefined>;
  deleteMicroApp(id: string, userId: string): Promise<boolean>;
  slugExists(slug: string): Promise<boolean>;

  getCommunityApps(category?: string): Promise<CommunityApp[]>;
  getCommunityAppById(id: string): Promise<CommunityApp | undefined>;
  getCommunityAppBySlug(slug: string): Promise<CommunityApp | undefined>;
  getCommunityAppByOriginalId(originalAppId: string): Promise<CommunityApp | undefined>;
  createCommunityApp(data: InsertCommunityApp): Promise<CommunityApp>;
  communitySlugExists(slug: string): Promise<boolean>;
}

class DatabaseStorage implements IStorage {
  async getMicroAppsByUser(userId: string): Promise<MicroApp[]> {
    return db.select().from(microApps).where(eq(microApps.userId, userId)).orderBy(desc(microApps.createdAt));
  }

  async getMicroAppById(id: string): Promise<MicroApp | undefined> {
    const [app] = await db.select().from(microApps).where(eq(microApps.id, id));
    return app;
  }

  async getMicroAppBySlug(slug: string): Promise<MicroApp | undefined> {
    const [app] = await db.select().from(microApps).where(eq(microApps.slug, slug));
    return app;
  }

  async createMicroApp(userId: string, data: InsertMicroApp): Promise<MicroApp> {
    const [app] = await db.insert(microApps).values({
      ...data,
      userId,
    }).returning();
    return app;
  }

  async updateMicroApp(id: string, userId: string, data: Partial<InsertMicroApp>): Promise<MicroApp | undefined> {
    const { slug: _slug, ...safeData } = data as any;
    const [app] = await db.update(microApps)
      .set({ ...safeData, updatedAt: new Date() })
      .where(and(eq(microApps.id, id), eq(microApps.userId, userId)))
      .returning();
    return app;
  }

  async deleteMicroApp(id: string, userId: string): Promise<boolean> {
    const result = await db.delete(microApps)
      .where(and(eq(microApps.id, id), eq(microApps.userId, userId)))
      .returning();
    return result.length > 0;
  }

  async slugExists(slug: string): Promise<boolean> {
    const [app] = await db.select().from(microApps).where(eq(microApps.slug, slug));
    return !!app;
  }

  async getCommunityApps(category?: string): Promise<CommunityApp[]> {
    if (category) {
      return db.select().from(communityApps).where(eq(communityApps.category, category)).orderBy(desc(communityApps.createdAt));
    }
    return db.select().from(communityApps).orderBy(desc(communityApps.createdAt));
  }

  async getCommunityAppById(id: string): Promise<CommunityApp | undefined> {
    const [app] = await db.select().from(communityApps).where(eq(communityApps.id, id));
    return app;
  }

  async getCommunityAppBySlug(slug: string): Promise<CommunityApp | undefined> {
    const [app] = await db.select().from(communityApps).where(eq(communityApps.slug, slug));
    return app;
  }

  async getCommunityAppByOriginalId(originalAppId: string): Promise<CommunityApp | undefined> {
    const [app] = await db.select().from(communityApps).where(eq(communityApps.originalAppId, originalAppId));
    return app;
  }

  async createCommunityApp(data: InsertCommunityApp): Promise<CommunityApp> {
    const [app] = await db.insert(communityApps).values(data).returning();
    return app;
  }

  async communitySlugExists(slug: string): Promise<boolean> {
    const [app] = await db.select().from(communityApps).where(eq(communityApps.slug, slug));
    return !!app;
  }
}

export const storage = new DatabaseStorage();
