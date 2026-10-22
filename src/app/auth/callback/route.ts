import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");

  const supabase = await createSupabaseServerClient();

  if (!tokenHash || type !== "magiclink") {
    return NextResponse.redirect(
      new URL("/admin/login?reason=sso", url.origin)
    );
  }

  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: "magiclink",
  });

  if (error) {
    return NextResponse.redirect(
      new URL("/admin/login?reason=sso", url.origin)
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_openpage_admin");

  if (!user || adminError || isAdmin !== true) {
    await supabase.auth.signOut();

    return NextResponse.redirect(
      new URL("/admin/login?reason=unauthorized", url.origin)
    );
  }

  const response = NextResponse.redirect(
    new URL("/admin", url.origin)
  );

  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");

  return response;
}