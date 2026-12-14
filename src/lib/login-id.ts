// 운영진은 이메일 대신 아이디로 로그인한다. Supabase 인증은 이메일이 필요해서
// 아이디 뒤에 실제로 존재할 수 없는 주소(.invalid)를 붙여 저장한다.
// scripts/staff-account.mjs도 이 파일을 쓰므로 다른 모듈을 가져오지 않는다.

const STAFF_DOMAIN = "staff.startrun.invalid";

/** 영문 소문자로 시작, 소문자·숫자·`_`·`-`·`.` 3~20자 */
export function isStaffId(id: string): boolean {
  return /^[a-z][a-z0-9_.-]{2,19}$/.test(id) && !id.endsWith(".") && !id.includes("..");
}

/** 로그인 칸에 입력한 값을 인증에 쓸 이메일로. `@`가 있으면 그대로, 없으면 아이디로 본다 */
export function toLoginEmail(input: string): string {
  const value = input.trim();
  return value.includes("@") ? value : `${value.toLowerCase()}@${STAFF_DOMAIN}`;
}
