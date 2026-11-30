"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type ClientPageSummary = {
  id: string;
  projectName: string;
  boardName: string | null;
  publicUrl: string;
  ownerNote: string;
};

type Props = {
  canCreate: boolean;
  defaultBoardId: string | null;
  defaultBoardName: string | null;
  trelloConnected: boolean;
};

export function ClientPagesPanel({
  canCreate,
  defaultBoardId,
  defaultBoardName,
  trelloConnected,
}: Props) {
  const [pages, setPages] = useState<ClientPageSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [projectName, setProjectName] = useState(defaultBoardName ?? "");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/client-pages");
    const data = (await res.json()) as {
      pages?: ClientPageSummary[];
      error?: string;
    };
    setLoading(false);
    if (data.pages) setPages(data.pages);
    if (!res.ok) setError(data.error ?? "Failed to load pages");
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (defaultBoardName) setProjectName(defaultBoardName);
  }, [defaultBoardName]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!defaultBoardId || !defaultBoardName) {
      setError("Select a Trello board below before creating a client page.");
      return;
    }
    setCreating(true);
    setError(null);
    const res = await fetch("/api/client-pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectName: projectName.trim() || defaultBoardName,
        boardId: defaultBoardId,
        boardName: defaultBoardName,
      }),
    });
    const data = (await res.json()) as { error?: string; message?: string };
    setCreating(false);
    if (!res.ok) {
      setError(data.message ?? data.error ?? "Could not create page");
      return;
    }
    await load();
  }

  async function onDelete(id: string) {
    if (!confirm("Delete this client page? The public link will stop working.")) return;
    await fetch(`/api/client-pages/${id}`, { method: "DELETE" });
    await load();
  }

  async function copyLink(url: string) {
    await navigator.clipboard.writeText(url);
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <ClientPagesHeading trelloConnected={trelloConnected} />
      {!trelloConnected ? (
        <p className="mt-2 text-sm text-zinc-600">
          Connect Trello first, then create a shareable client page for your selected board.
        </p>
      ) : null}

      {loading ? (
        <p className="mt-4 text-sm text-zinc-500">Loading client pages…</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {pages.length === 0 ? (
            <li className="text-sm text-zinc-500">No client pages yet.</li>
          ) : (
            pages.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-2 rounded-lg border border-zinc-100 bg-zinc-50 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold text-zinc-900">{p.projectName}</p>
                  {p.boardName ? (
                    <p className="text-xs text-zinc-500">Board: {p.boardName}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => copyLink(p.publicUrl)}
                    className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-white"
                  >
                    Copy link
                  </button>
                  <Link
                    href={`/dashboard/client-pages/${p.id}`}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => onDelete(p.id)}
                    className="rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>
      )}

      {trelloConnected && defaultBoardId ? (
        <form onSubmit={onCreate} className="mt-6 border-t border-zinc-100 pt-6">
          <p className="text-sm font-semibold text-zinc-900">New client page</p>
          {!canCreate ? (
            <p className="mt-2 text-sm text-amber-800">
              You&apos;ve used your free page. Additional pages need the $2.99/mo plan (Week 4).
            </p>
          ) : (
            <>
              <label className="mt-3 flex flex-col gap-1 text-sm">
                <span className="font-medium text-zinc-700">Project name</span>
                <input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="rounded-lg border border-zinc-300 px-3 py-2"
                  placeholder={defaultBoardName ?? "Project name"}
                />
              </label>
              <p className="mt-1 text-xs text-zinc-500">
                Uses board: {defaultBoardName}
              </p>
              <button
                type="submit"
                disabled={creating || !canCreate}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {creating ? "Creating…" : "Create client page"}
              </button>
            </>
          )}
        </form>
      ) : null}

      {error ? (
        <p className="mt-3 text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function ClientPagesHeading({ trelloConnected }: { trelloConnected: boolean }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-lg font-semibold text-zinc-900">Client pages</h2>
      {trelloConnected ? (
        <span className="text-xs text-zinc-500">1 free, then $2.99/mo</span>
      ) : null}
    </div>
  );
}