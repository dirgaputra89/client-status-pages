import { redirect } from "next/navigation";

export const instant = false;
import { ClientPagesPanel } from "@/components/client-pages-panel";
import { TrelloDashboard } from "@/components/trello-dashboard";
import { LogoutButton } from "@/components/logout-button";
import { getUserById } from "@/lib/auth";
import {
  canCreateClientPage,
  countClientPagesForUser,
} from "@/lib/client-pages";
import { getSession } from "@/lib/session";
import { getTrelloConnection } from "@/lib/trello-connection";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function DashboardPage({ searchParams }: PageProps) {
  const session = await getSession();
  if (!session) redirect("/login");

  const user = await getUserById(session.sub);
  if (!user) redirect("/login");

  const connection = await getTrelloConnection(session.sub);
  const pageCount = await countClientPagesForUser(session.sub);
  const allowNewPage = canCreateClientPage(user, pageCount);
  const params = await searchParams;
  const connectedFlag = params.connected === "1";
  const trelloError =
    typeof params.trello_error === "string" ? params.trello_error : null;

  return (
    <div className="min-h-full bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
          <div>
            <p className="text-sm font-semibold text-blue-600">Client Status Pages</p>
            <h1 className="text-xl font-bold text-zinc-900">Dashboard</h1>
            <p className="text-sm text-zinc-600">{session.email}</p>
          </div>
          <LogoutButton />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {connectedFlag ? (
          <p className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Trello connected successfully.
          </p>
        ) : null}
        {trelloError ? (
          <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            Trello connection failed ({trelloError}). Try again or check your API key settings.
          </p>
        ) : null}

        <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900">
          <strong className="font-semibold">Plan:</strong>{" "}
          {user.plan === "free"
            ? `Free — up to ${user.maxClientPages} client page (entitlements stub). Paid tier $2.99/mo ships Week 4.`
            : "Paid"}
        </div>

        <div className="mb-8">
          <ClientPagesPanel
            canCreate={allowNewPage}
            trelloConnected={Boolean(connection)}
            defaultBoardId={connection?.selectedBoardId ?? null}
            defaultBoardName={connection?.selectedBoardName ?? null}
          />
        </div>

        <TrelloDashboard
          connected={Boolean(connection)}
          trelloUsername={connection?.trelloUsername ?? null}
          selectedBoardId={connection?.selectedBoardId ?? null}
          selectedBoardName={connection?.selectedBoardName ?? null}
        />
      </main>
    </div>
  );
}