import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { randomId } from "./ids";

const BCRYPT_ROUNDS = 12;

export async function createUser(
  email: string,
  password: string,
): Promise<User> {
  const normalized = email.trim().toLowerCase();
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, normalized))
    .get();
  if (existing) {
    throw new Error("EMAIL_IN_USE");
  }
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user: User = {
    id: randomId(),
    email: normalized,
    passwordHash,
    plan: "free",
    maxClientPages: 1,
    createdAt: new Date(),
  };
  await db.insert(users).values(user);
  return user;
}

export async function verifyUser(
  email: string,
  password: string,
): Promise<User | null> {
  const normalized = email.trim().toLowerCase();
  const user = await db
    .select()
    .from(users)
    .where(eq(users.email, normalized))
    .get();
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  return ok ? user : null;
}

export async function getUserById(id: string): Promise<User | null> {
  return (
    (await db.select().from(users).where(eq(users.id, id)).get()) ?? null
  );
}