import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { syncClientPageByToken } from "@/lib/sync-client-page";

export const instant = false;

type PageProps = {
  params: Promise<{ token: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  const result = await syncClientPageByToken(token);
  if (!result) {
    return { title: "Not found", robots: { index: false, follow: false } };
  }
  return {
    title: `${result.view.projectName} — Status`,
    robots: { index: false, follow: false },
  };
}

export default async function PublicClientPage({ params }: PageProps) {
  const { token } = await params;
  const result = await syncClientPageByToken(token);
  if (!result) notFound();

  const { view } = result;
  const lastUpdated = view.stage?.lastActivityAt ?? view.lastSyncedAt;

  return (
    <div className="min-h-full bg-gradient-to-b from-slate-50 to-white">
      <main className="mx-auto flex max-w-lg flex-col gap-8 px-4 py-12">
        <header>
          <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
            Project status
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {view.projectName}
          </h1>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Current stage</p>
          {view.stage ? (
            <p className="mt-2 inline-flex rounded-full bg-blue-600 px-4 py-1.5 text-lg font-semibold text-white">
              {view.stage.stageLabel}
            </p>
          ) : (
            <p className="mt-2 text-lg text-slate-600">No activity on visible lists yet.</p>
          )}
          <p className="mt-4 text-sm text-slate-600">
            Last updated{" "}
            <time dateTime={lastUpdated.toISOString()}>
              {lastUpdated.toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </time>
          </p>
          {view.syncError ? (
            <p className="mt-3 text-sm text-amber-700" role="status">
              Showing last known status — live sync is temporarily unavailable.
            </p>
          ) : null}
        </section>

        {view.ownerNote ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Note</p>
            <p className="mt-2 whitespace-pre-wrap text-slate-800">{view.ownerNote}</p>
          </section>
        ) : null}

        <footer className="text-center text-xs text-slate-400">
          Powered by Client Status Pages
        </footer>
      </main>
    </div>
  );
}