import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getTrelloConnection } from "@/lib/trello-connection";
import { fetchBoardCards, fetchBoardLists } from "@/lib/trello-api";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const connection = await getTrelloConnection(session.sub);
  if (!connection) {
    return NextResponse.json({ error: "Trello not connected" }, { status: 400 });
  }

  const url = new URL(request.url);
  const boardId = url.searchParams.get("boardId") ?? connection.selectedBoardId;
  if (!boardId) {
    return NextResponse.json({ error: "No board selected" }, { status: 400 });
  }

  try {
    const [lists, cards] = await Promise.all([
      fetchBoardLists(connection, boardId),
      fetchBoardCards(connection, boardId),
    ]);
    const listById = new Map(lists.map((l) => [l.id, l.name]));
    const rows = cards
      .filter((c) => !c.closed)
      .map((c) => ({
        cardId: c.id,
        cardName: c.name,
        listId: c.idList,
        listName: listById.get(c.idList) ?? "Unknown list",
        dateLastActivity: c.dateLastActivity,
      }))
      .sort(
        (a, b) =>
          new Date(b.dateLastActivity).getTime() -
          new Date(a.dateLastActivity).getTime(),
      );

    return NextResponse.json({
      boardId,
      boardName: connection.selectedBoardName,
      lists,
      cards: rows,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to load board" }, { status: 502 });
  }
}