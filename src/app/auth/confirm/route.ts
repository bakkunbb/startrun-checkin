// 가입 인증 메일의 링크가 오는 곳(양식: supabase/templates/confirmation.html).
// 링크의 token_hash만으로 확인해서, 가입한 브라우저가 아닌 곳(메일 앱 안 브라우저 등)에서 열어도 로그인된다
import { NextResponse, type NextRequest } from "next/server";
import { authLinkFailed } from "@/lib/auth-link";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");

  if (tokenHash) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type: "email", token_hash: tokenHash });
    if (!error) return NextResponse.redirect(`${origin}/`);
  }

  return authLinkFailed(origin);
}
