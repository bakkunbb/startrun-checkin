/** 운영진 아이디는 짐작하기 쉬워서 비밀번호를 길게 받는다 */
export const STAFF_PASSWORD_MIN = 12;

export type PasswordField = "current" | "next" | "confirm";

/** 비밀번호 변경 입력 검사. 문제가 있으면 어느 칸인지와 안내, 없으면 null */
export function passwordChangeError(input: Record<PasswordField, string>): { field: PasswordField; error: string } | null {
  const { current, next, confirm } = input;
  const empty = (["current", "next", "confirm"] as const).find((field) => !input[field]);
  if (empty) return { field: empty, error: "세 칸을 모두 입력해 주세요." };
  if (next.length < STAFF_PASSWORD_MIN) return { field: "next", error: `새 비밀번호는 ${STAFF_PASSWORD_MIN}자 이상으로 정해 주세요.` };
  if (next !== confirm) return { field: "confirm", error: "새 비밀번호 두 칸이 서로 달라요." };
  if (next === current) return { field: "next", error: "지금 비밀번호와 다른 비밀번호를 정해 주세요." };
  return null;
}
