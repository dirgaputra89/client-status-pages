"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type ListRow = { id: string; name: string };

type PageData = {
  id: string;
  projectName: string;
  boardName: string | null;
  ownerNote: string;
  publicUrl: string;
  hiddenListIds: string[];
  stageLabels: Record<string, string>;
};

export function ClientPageEditor({ pageId }: { pageId: string }) {
  const [page, setPage] = useState<PageData | null>(null);
  const [lists, setLists] = useState<ListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/client-pages/${pageId}`);
    const data = (await res.json()) as {
      page?: PageData;
      lists?: ListRow[];
      error?: string;
    };
    setLoading(false);
    if (!res.ok || !data.page) {
      setError(data.error ?? "Failed to load");
      return;
    }
    setPage(data.page);
    setLists(data.lists ?? []);
  }, [pageId]);

  useEffect(() => {
    void load();
  }, [load]);

  function toggleHidden(listId: string) {
    if (!page) return;
    const hidden = new Set(page.hiddenListIds);
    if (hidden.has(listId)) hidden.delete(listId);
    else hidden.add(listId);
    setPage({ ...page, hiddenListIds: [...hidden] });
  }

  function setLabel(listId: string, value: string) {
    if (!page) return;
    setPage({
      ...page,
      stageLabels: { ...page.stageLabels, [listId]: value },
    });
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!page) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/client-pages/${pageId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectName: page.projectName,
        ownerNote: page.ownerNote,
        hiddenListIds: page.hiddenListIds,
        stageLabels: page.stageLabels,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      setError(data.error ?? "Save failed");
      return;
    }
    setMessage("Saved.");
  }

  if (loading) {
    return <p className="text-sm text-zinc-500">Loading…</p>;
  }
  if (!page) {
    return <p className="text-sm text-red-600">{error ?? "Not found"}</p>;
  }

  return (
    <form onSubmit={onSave} className="flex flex-col gap-6">
      <div>
        <Link href="/dashboard" className="text-sm font-medium text-blue-600 hover:underline">
          ← Dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-zinc-900">{page.projectName}</h1>
        {page.boardName ? (
          <p className="text-sm text-zinc-500">Trello board: {page.boardName}</p>
        ) : null}
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-4">
        <p className="text-sm font-medium text-zinc-700">Public link</p>
        <p className="mt-1 break-all font-mono text-sm text-zinc-600">{page.publicUrl}</p>
        <a
          href={page.publicUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-block text-sm font-medium text-blue-600 hover:underline"
        >
          Open client view
        </a>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-zinc-700">Project name (client sees this)</span>
        <input
          value={page.projectName}
          onChange={(e) => setPage({ ...page, projectName: e.target.value })}
          className="rounded-lg border border-zinc-300 px-3 py-2"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-zinc-700">Short note for client</span>
        <textarea
          value={page.ownerNote}
          onChange={(e) => setPage({ ...page, ownerNote: e.target.value })}
          rows={4}
          maxLength={2000}
          className="rounded-lg border border-zinc-300 px-3 py-2"
          placeholder="Optional message — not synced from Trello comments"
        />
      </label>

      <section>
        <h2 className="text-sm font-semibold text-zinc-900">Lists &amp; stages</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Stage follows the most recently moved card among non-hidden lists. Rename labels for clients.
        </p>
        <ul className="mt-4 flex flex-col gap-3">
          {lists.map((list) => (
            <li
              key={list.id}
              className="flex flex-col gap-2 rounded-lg border border-zinc-100 p-3 sm:flex-row sm:items-center"
            >
              <label className="flex items-center gap-2 text-sm sm:w-40">
                <input
                  type="checkbox"
                  checked={page.hiddenListIds.includes(list.id)}
                  onChange={() => toggleHidden(list.id)}
                />
                <span className="text-zinc-700">Hide</span>
              </label>
              <span className="text-sm font-medium text-zinc-900 sm:w-36">{list.name}</span>
              <input
                type="text"
                value={page.stageLabels[list.id] ?? ""}
                onChange={(e) => setLabel(list.id, e.target.value)}
                placeholder={`Client label (default: ${list.name})`}
                className="flex-1 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm"
              />
            </li>
          ))}
        </ul>
      </section>

      {message ? <p className="text-sm text-green-700">{message}</p> : null}
      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 sm:w-auto sm:px-8"
      >
        {saving ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}