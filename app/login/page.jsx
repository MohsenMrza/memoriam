import Header from "@/components/Header";
import LoginForm from "@/components/LoginForm";

export const metadata = { title: "Sign in · Memoriam" };

export default function LoginPage({ searchParams }) {
  // only allow redirects within this site
  const next = /^\/(?![/\\])/.test(searchParams.next || "") ? searchParams.next : "/";
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-md px-4 pb-16 pt-10">
        <LoginForm next={next} />
      </main>
    </>
  );
}
