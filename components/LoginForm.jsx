"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isConfigured } from "@/lib/supabase/config";

const field = "mt-1 w-full rounded-xl bg-sand-100 px-4 py-3 text-forest-950";

export default function LoginForm({ next }) {
  const router = useRouter();
  const [signUp, setSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const supabase = createClient();
    const { data, error } = signUp
      ? await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
        })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) return setMessage(error.message);
    if (!data.session) return setMessage("Check your email to confirm your account.");
    router.push(next);
    router.refresh();
  }

  if (!isConfigured) {
    return <p className="card p-6">Accounts aren&apos;t set up yet. See GUIDE.md to connect the database.</p>;
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <h1 className="font-serif text-3xl">{signUp ? "Create an account" : "Sign in"}</h1>
      <label className="block">
        Email
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      </label>
      <label className="block">
        Password
        <input
          type="password"
          required
          minLength={8}
          autoComplete={signUp ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={field}
        />
      </label>
      {message && <p role="alert" className="text-sm text-sand-200">{message}</p>}
      <button disabled={busy} className="w-full rounded-full bg-sand-200 px-6 py-3 font-medium text-forest-950 disabled:opacity-50">
        {busy ? "Please wait…" : signUp ? "Sign up" : "Sign in"}
      </button>
      <button type="button" onClick={() => { setSignUp(!signUp); setMessage(""); }} className="w-full text-sm underline">
        {signUp ? "I already have an account" : "New here? Create an account"}
      </button>
    </form>
  );
}
