import { redirect } from "next/navigation";
import { ClientPageEditor } from "@/components/client-page-editor";
import { LogoutButton } from "@/components/logout-button";
import { getClientPageById } from "@/lib/client-pages";
import { getSession } from "@/lib/session";

export const instant = false;

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditClientPageRoute({ params }: PageProps) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  const page = await getClientPageById(session.sub, id);
  if (!page) redirect("/dashboard");

  return (
    <div className="min-h-full bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4">
          <p className="text-sm font-semibold text-blue-600">Client Status Pages</p>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <ClientPageEditor pageId={id} />
      </main>
    </div>
  );
}