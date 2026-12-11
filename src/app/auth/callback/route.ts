// 가입 인증 메일의 링크가 돌아오는 곳: 인증 코드를 로그인 세션으로 바꾼 뒤 첫 화면으로
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}/`);
    }
  }

  const message = encodeURIComponent("인증 링크가 만료됐거나 올바르지 않아요. 다시 로그인해 주세요.");
  return NextResponse.redirect(`${origin}/login?error=${message}`);
}
