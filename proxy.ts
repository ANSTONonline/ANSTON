import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSanctionedPlace } from "@/lib/sanctions";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

// U.S. law doesn't allow Anston to serve places under full sanctions, so
// visitors there (by IP address, from Vercel) get a short notice instead.
function blockedPage() {
  return new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not available | Anston</title></head><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1rem;text-align:center;color:#111"><h1 style="color:#7A1E2B">ANSTON</h1><p>Sorry, Anston isn't available in your region because of U.S. sanctions laws.</p></body></html>`,
    { status: 451, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

// Keeps the signed-in user's session fresh on every page load.
export async function proxy(request: NextRequest) {
  if (isSanctionedPlace(request.headers.get("x-vercel-ip-country"), request.headers.get("x-vercel-ip-country-region"))) {
    return blockedPage();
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
