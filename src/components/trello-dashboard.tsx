"use client";

import { useCallback, useEffect, useState } from "react";

type Board = { id: string; name: string; url: string };
type ListRow = { id: string; name: string; pos: number; closed: boolean };
type CardRow = {
  cardId: string;
  cardName: string;
  listId: string;
  listName: string;
  dateLastActivity: string;
};

type Overview = {
  boardId: string;
  boardName: string | null;
  lists: ListRow[];
  cards: CardRow[];
};

type Props = {
  connected: boolean;
  trelloUsername: string | null;
  selectedBoardId: string | null;
  selectedBoardName: string | null;
};

export function TrelloDashboard({
  connected,
  trelloUsername,
  selectedBoardId,
  selectedBoardName,
}: Props) {
  const [boards, setBoards] = useState<Board[]>([]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loadingBoards, setLoadingBoards] = useState(false);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentBoardId, setCurrentBoardId] = useState(selectedBoardId ?? "");

  const loadOverview = useCallback(async (boardId: string) => {
    if (!boardId) return;
    setLoadingOverview(true);
    setError(null);
    const res = await fetch(`/api/trello/board/overview?boardId=${encodeURIComponent(boardId)}`);
    const data = (await res.json()) as Overview & { error?: string };
    setLoadingOverview(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to load board");
      return;
    }
    setOverview(data);
  }, []);

  useEffect(() => {
    if (!connected) return;
    setLoadingBoards(true);
    fetch("/api/trello/boards")
      .then((r) => r.json())
      .then((data: { boards?: Board[]; error?: string }) => {
        setLoadingBoards(false);
        if (data.boards) setBoards(data.boards);
        if (data.error) setError(data.error);
      })
      .catch(() => {
        setLoadingBoards(false);
        setError("Failed to load boards");
      });
  }, [connected]);

  useEffect(() => {
    if (currentBoardId) {
      void loadOverview(currentBoardId);
    }
  }, [currentBoardId, loadOverview]);

  async function onSelectBoard(boardId: string) {
    const board = boards.find((b) => b.id === boardId);
    if (!board) return;
    setCurrentBoardId(boardId);
    setError(null);
    const res = await fetch("/api/trello/board/select", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ boardId: board.id, boardName: board.name }),
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Failed to save board");
    }
    await loadOverview(boardId);
  }

  if (!connected) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900">Connect Trello</h2>
        <p className="mt-2 text-sm text-zinc-600">
          Link your Trello account (read-only) to pick a board and preview lists and cards in
          your dashboard. Tokens are encrypted at rest.
        </p>
        <a
          href="/api/trello/connect"
          className="mt-4 inline-flex rounded-lg bg-[#0079BF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#026aa7]"
        >
          Connect Trello
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <BoardPickerHeader
          trelloUsername={trelloUsername}
          loadingBoards={loadingBoards}
          boards={boards}
          currentBoardId={currentBoardId}
          selectedBoardName={selectedBoardName}
          onSelectBoard={onSelectBoard}
        />
        {error ? (
          <p className="mt-3 text-sm text-red-600" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      {currentBoardId ? (
        <BoardOverview
          overview={overview}
          loading={loadingOverview}
          fallbackName={selectedBoardName}
        />
      ) : null}
    </div>
  );
}

function BoardPickerHeader(props: {
  trelloUsername: string | null;
  loadingBoards: boolean;
  boards: Board[];
  currentBoardId: string;
  selectedBoardName: string | null;
  onSelectBoard: (id: string) => void;
}) {
  const {
    trelloUsername,
    loadingBoards,
    boards,
    currentBoardId,
    selectedBoardName,
    onSelectBoard,
  } = props;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ConnectedHeading trelloUsername={trelloUsername} />
        <a
          href="/api/trello/connect"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          Reconnect
        </a>
      </div>
      <label className="mt-4 flex flex-col gap-1 text-sm">
        <span className="font-medium text-zinc-700">Board</span>
        <select
          className="rounded-lg border border-zinc-300 px-3 py-2"
          disabled={loadingBoards}
          value={currentBoardId}
          onChange={(e) => onSelectBoard(e.target.value)}
        >
          <option value="">
            {loadingBoards ? "Loading boards…" : "Select a board"}
          </option>
          {boards.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        {selectedBoardName && !currentBoardId ? (
          <span className="text-zinc-500">Saved: {selectedBoardName}</span>
        ) : null}
      </label>
    </>
  );
}

function ConnectedHeading({ trelloUsername }: { trelloUsername: string | null }) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-zinc-900">Trello connected</h2>
      {trelloUsername ? (
        <p className="text-sm text-zinc-600">Signed in as @{trelloUsername}</p>
      ) : null}
    </div>
  );
}

function BoardOverview({
  overview,
  loading,
  fallbackName,
}: {
  overview: Overview | null;
  loading: boolean;
  fallbackName: string | null;
}) {
  const title = overview?.boardName ?? fallbackName ?? "Board preview";

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-zinc-900">{title}</h3>
      <p className="mt-1 text-sm text-zinc-600">
        Read-only preview of open lists and cards (Week 1). Card comments and descriptions are
        never shown here.
      </p>

      {loading ? (
        <p className="mt-4 text-sm text-zinc-500">Loading board…</p>
      ) : overview ? (
        <>
          <h4 className="mt-6 text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Lists ({overview.lists.length})
          </h4>
          <ul className="mt-2 flex flex-wrap gap-2">
            {overview.lists.map((list) => (
              <li
                key={list.id}
                className="rounded-full bg-zinc-100 px-3 py-1 text-sm text-zinc-800"
              >
                {list.name}
              </li>
            ))}
          </ul>

          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-xs uppercase text-zinc-500">
                  <th className="px-2 py-2 font-medium">Card</th>
                  <th className="px-2 py-2 font-medium">List</th>
                  <th className="px-2 py-2 font-medium">Last activity</th>
                </tr>
              </thead>
              <tbody>
                {overview.cards.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-2 py-4 text-zinc-500">
                      No open cards on this board.
                    </td>
                  </tr>
                ) : (
                  overview.cards.map((card) => (
                    <tr key={card.cardId} className="border-b border-zinc-100">
                      <td className="px-2 py-2 font-medium text-zinc-900">{card.cardName}</td>
                      <td className="px-2 py-2 text-zinc-700">{card.listName}</td>
                      <td className="px-2 py-2 text-zinc-600">
                        {new Date(card.dateLastActivity).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}