import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/session";
import { getTrelloConnection, setSelectedBoard } from "@/lib/trello-connection";

const bodySchema = z.object({
  boardId: z.string().min(1),
  boardName: z.string().min(1),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const connection = await getTrelloConnection(session.sub);
  if (!connection) {
    return NextResponse.json({ error: "Trello not connected" }, { status: 400 });
  }
  try {
    const json = await request.json();
    const { boardId, boardName } = bodySchema.parse(json);
    await setSelectedBoard(session.sub, boardId, boardName);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Failed to save board" }, { status: 500 });
  }
}