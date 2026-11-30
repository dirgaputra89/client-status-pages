import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <span className="text-sm font-semibold text-blue-600">Client Status Pages</span>
          <div className="flex gap-3 text-sm">
            <Link href="/login" className="font-medium text-zinc-700 hover:text-zinc-900">
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-700"
            >
              Sign up free
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-1 flex-col justify-center px-4 py-16">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Trello-first</p>
        <h1 className="mt-2 max-w-2xl text-4xl font-bold tracking-tight text-zinc-900">
          A client link that shows status, without giving them your board.
        </h1>
        <p className="mt-4 max-w-xl text-lg text-zinc-600">
          Connect Trello, map lists to client-visible stages, and share an unguessable status URL.
          Week 1: owner login, Trello OAuth, and read-only board preview.
        </p>
        <ul className="mt-6 space-y-2 text-sm text-zinc-700">
          <li>✓ 1 free client page, then $2.99/mo for more</li>
          <li>✓ Tokens encrypted at rest; read-only Trello access</li>
          <li>✓ Client comments never exposed on the public page (Week 2+)</li>
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/signup"
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Start free
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-zinc-300 bg-white px-5 py-3 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            I have an account
          </Link>
        </div>
      </main>
    </div>
  );
}