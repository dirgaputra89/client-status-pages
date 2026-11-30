import { NextResponse } from "next/server";
import { z } from "zod";
import { createUser } from "@/lib/auth";
import { createSessionToken, setSessionCookie } from "@/lib/session";

const bodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const { email, password } = bodySchema.parse(json);
    const user = await createUser(email, password);
    const token = await createSessionToken({ sub: user.id, email: user.email });
    await setSessionCookie(token);
    return NextResponse.json({ ok: true, email: user.email });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    if (err instanceof Error && err.message === "EMAIL_IN_USE") {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }
    console.error(err);
    return NextResponse.json({ error: "Signup failed" }, { status: 500 });
  }
}