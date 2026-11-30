import { eq } from "drizzle-orm";
import { db } from "@/db";
import { trelloOAuthPending } from "@/db/schema";
import { randomId } from "./ids";

export async function saveOAuthPending(
  userId: string,
  requestToken: string,
  requestTokenSecret: string,
): Promise<void> {
  await db.delete(trelloOAuthPending).where(eq(trelloOAuthPending.userId, userId));
  await db.insert(trelloOAuthPending).values({
    id: randomId(),
    userId,
    requestToken,
    requestTokenSecret,
    createdAt: new Date(),
  });
}

export async function consumeOAuthPending(requestToken: string) {
  const row = await db
    .select()
    .from(trelloOAuthPending)
    .where(eq(trelloOAuthPending.requestToken, requestToken))
    .get();
  if (!row) return null;
  await db
    .delete(trelloOAuthPending)
    .where(eq(trelloOAuthPending.id, row.id));
  return row;
}