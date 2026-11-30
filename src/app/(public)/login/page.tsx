import { LoginForm } from "@/features/auth/login-form";

export default function LoginPage() {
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
          naveed.masood@arbisoft.com
        </a>{" "}
        to request access.
      </p>
    </main>
  );
}
