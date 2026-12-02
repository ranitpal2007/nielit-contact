import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { campusRecords, users } from './schema.ts';

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null,
) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName ?? null,
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Failed to upsert Cloud SQL user:', error);
    throw new Error('Unable to sync user profile with database.', { cause: error });
  }
}

export async function listUserCampusRecords(uid: string) {
  try {
    return await db
      .select({
        id: campusRecords.id,
        title: campusRecords.title,
        branch: campusRecords.branch,
        category: campusRecords.category,
        content: campusRecords.content,
        createdAt: campusRecords.createdAt,
      })
      .from(campusRecords)
      .innerJoin(users, eq(campusRecords.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(campusRecords.createdAt));
  } catch (error) {
    console.error('Database query failed (listUserCampusRecords):', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createUserCampusRecord(
  uid: string,
  email: string,
  displayName: string | null | undefined,
  input: {
    title: string;
    branch: string;
    category: string;
    content: string;
  },
) {
  try {
    const dbUser = await getOrCreateUser(uid, email, displayName);
    const inserted = await db
      .insert(campusRecords)
      .values({
        userId: dbUser.id,
        title: input.title,
        branch: input.branch,
        category: input.category,
        content: input.content,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database insert failed (createUserCampusRecord):', error);
    throw new Error('Unable to save campus record.', { cause: error });
  }
}

export async function deleteUserCampusRecord(uid: string, recordId: number) {
  try {
    const owner = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!owner.length) return false;

    const deleted = await db
      .delete(campusRecords)
      .where(
        and(
          eq(campusRecords.id, recordId),
          eq(campusRecords.userId, owner[0].id),
        ),
      )
      .returning();
    return deleted.length > 0;
  } catch (error) {
    console.error('Database delete failed (deleteUserCampusRecord):', error);
    throw new Error('Unable to remove campus record.', { cause: error });
  }
}
