import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => req.cookies.getAll(), setAll: (l: any[]) => { res = NextResponse.next({ request: req }); l.forEach((c: any) => res.cookies.set(c.name, c.value, c.options)); } },
  });
  const { data: { user } } = await sb.auth.getUser();
  const path = req.nextUrl.pathname;
  if (!user && path !== "/login") return NextResponse.redirect(new URL("/login", req.url));
  if (user && path.startsWith("/admin")) {
    const { data } = await sb.from("profiles").select("role").eq("user_id", user.id).single();
    if (data?.role !== "admin") return NextResponse.redirect(new URL("/", req.url));
  }
  return res;
}
export const config = { matcher: ["/((?!_next|favicon.ico).*)"] };
