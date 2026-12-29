import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Landing point for the email confirmation link.
export async function GET(request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") || "/";
  const safeNext = /^\/(?![/\\])/.test(next) ? next : "/";
  if (code) {
    const { error } = await createClient().auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext, url.origin));
  }
  return NextResponse.redirect(new URL("/login", url.origin));
}
