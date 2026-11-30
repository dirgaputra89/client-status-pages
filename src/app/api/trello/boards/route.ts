import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getTrelloConnection } from "@/lib/trello-connection";
import { fetchMemberBoards } from "@/lib/trello-api";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const connection = await getTrelloConnection(session.sub);
  if (!connection) {
    return NextResponse.json({ error: "Trello not connected" }, { status: 400 });
  }
  try {
    const boards = await fetchMemberBoards(connection);
    return NextResponse.json({ boards });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to load boards" }, { status: 502 });
  }
}