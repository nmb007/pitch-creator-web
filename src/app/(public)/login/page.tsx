"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { LoginForm } from "@/features/auth/login-form";
import { useHydrated, useSession } from "@/shared/session/use-session";

export default function LoginPage() {
  const router = useRouter();
  const session = useSession();
  const hydrated = useHydrated();

  useEffect(() => {
    if (hydrated && session) {
      router.replace("/decks");
    }
  }, [hydrated, router, session]);

  if (!hydrated || session) {
    return <p className="p-8">Opening the app…</p>;
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="flex flex-col items-center text-center">
        <img src="/logo.png?v=2" alt="" width={72} height={72} className="h-[72px] w-[72px]" />
        <p className="mt-3 text-2xl font-semibold tracking-tight text-[var(--ink)]">Pitch Creator</p>
      </div>
      <h1 className="mt-6 text-center text-xl font-semibold">Sign in</h1>
      <LoginForm />
      <p className="mt-6 text-center text-sm text-stone-600">
        Need an account? Email{" "}
        <a
          className="text-emerald-900 underline underline-offset-2"
          href="mailto:naveed.masood@arbisoft.com"
        >
          site admin
        </a>{" "}
        to request access.
      </p>
    </main>
  );
}
