import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export default function SignupPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <Link href="/" className="text-sm font-semibold text-blue-600 hover:underline">
          Client Status Pages
        </Link>
        <h1 className="mt-4 text-2xl font-bold text-zinc-900">Create account</h1>
        <p className="mt-1 text-sm text-zinc-600">
          1 free client page, then $2.99/mo for more (billing in a later release).
        </p>
        <div className="mt-6">
          <AuthForm mode="signup" />
        </div>
      </div>
    </div>
  );
}