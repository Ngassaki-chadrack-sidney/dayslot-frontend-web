import { updateSession } from "@/lib/supabase/proxy";
import { NextResponse, type NextRequest } from "next/server";

/**
 * When the Supabase redirect allow-list doesn't contain `/auth/callback`,
 * Supabase falls back to the Site URL and appends the auth params there
 * (e.g. `/?code=...`). Forward those to the real callback route so the
 * PKCE exchange happens server-side and the user lands on the app.
 */
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const isAuthPath = pathname === "/auth" || pathname.startsWith("/auth/");
  const hasAuthParams =
    searchParams.has("code") ||
    searchParams.has("error_description") ||
    searchParams.has("error");

  if (!isAuthPath && hasAuthParams) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    return NextResponse.redirect(url);
  }

  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images - .svg, .png, .jpg, .jpeg, .gif, .webp
     * Feel free to modify this pattern to include more paths.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
