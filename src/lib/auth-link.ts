import { NextResponse } from "next/server";

/** 메일 링크로 로그인하지 못했을 때: 이미 인증된 경우가 많아 로그인을 먼저 권한다 */
export function authLinkFailed(origin: string) {
  const message = encodeURIComponent("인증 링크를 쓸 수 없어요. 이미 인증했다면 로그인해 주세요.");
  return NextResponse.redirect(`${origin}/login?error=${message}`);
}
