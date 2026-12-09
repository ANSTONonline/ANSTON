import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isBlockedPlace } from "@/lib/sanctions";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

// Shown to visitors from places under US sanctions (see lib/sanctions.ts).
// Vercel adds the visitor's country and region headers.
const UNAVAILABLE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Anston is not available</title></head>
<body style="font-family:system-ui,sans-serif;max-width:560px;margin:15vh auto;padding:0 24px;color:#222">
<h1 style="color:#7A1E2B">Anston is not available in your region</h1>
<p>Because of US sanctions laws and our payment provider's rules, Anston can't be used from this country or region.</p>
<p>Questions? Email support@myanston.com</p></body></html>`;

// Keeps the signed-in user's session fresh on every page load.
export async function proxy(request: NextRequest) {
  if (isBlockedPlace(request.headers.get("x-vercel-ip-country"), request.headers.get("x-vercel-ip-country-region"))) {
    return new NextResponse(UNAVAILABLE, { status: 451, headers: { "content-type": "text/html; charset=utf-8" } });
  }
  if (!URL || !KEY) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(URL, KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|sw\\.js|manifest\\.webmanifest|offline\\.html|icons/|logo\\.(?:svg|png)|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
