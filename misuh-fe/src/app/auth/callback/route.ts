import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(request: NextRequest) {
  const url = request.nextUrl.clone();
  const code = url.searchParams.get("code");
  const error = url.searchParams.get("error_description") ?? url.searchParams.get("error");
  const response = NextResponse.redirect(new URL(error ? `/?auth_error=${encodeURIComponent(error)}` : "/", url.origin));

  if (code) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.redirect(new URL("/?auth_error=auth_not_configured", url.origin));
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { flowType: "pkce", persistSession: false, autoRefreshToken: false },
    });
    const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) return NextResponse.redirect(new URL(`/?auth_error=${encodeURIComponent(exchangeError.message)}`, url.origin));
    const { access_token, refresh_token } = data.session!;
    response.cookies.set(`sb-${new URL(supabaseUrl).hostname.split(".")[0]}-auth-token`, JSON.stringify({ access_token, refresh_token }), {
      httpOnly: false,
      sameSite: "lax",
      secure: url.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  return response;
}
