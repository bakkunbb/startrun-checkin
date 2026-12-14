import { describe, expect, it } from "vitest";
import { passwordChangeError } from "./password";

const ok = { current: "temporary-pass", next: "new-password-1", confirm: "new-password-1" };

describe("passwordChangeError", () => {
  it("올바른 입력은 통과", () => {
    expect(passwordChangeError(ok)).toBeNull();
  });

  it.each([
    ["빈 칸", { current: "" }, "current", "세 칸"],
    ["12자 미만", { next: "short-pass1", confirm: "short-pass1" }, "next", "12자 이상"],
    ["확인 불일치", { confirm: "new-password-2" }, "confirm", "서로 달라요"],
    ["지금 것과 같음", { next: ok.current, confirm: ok.current }, "next", "다른 비밀번호"],
  ])("%s 거절", (_, patch, field, message) => {
    const result = passwordChangeError({ ...ok, ...patch });
    expect(result?.field).toBe(field);
    expect(result?.error).toContain(message);
  });
});
