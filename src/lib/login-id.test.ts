import { describe, expect, it } from "vitest";
import { isStaffId, toLoginEmail } from "./login-id";

describe("toLoginEmail", () => {
  it("이메일은 그대로 둔다", () => {
    expect(toLoginEmail(" Runner@example.com ")).toBe("Runner@example.com");
  });

  it("아이디에는 내부 주소를 붙이고 소문자로 맞춘다", () => {
    expect(toLoginEmail(" Coach1 ")).toBe("coach1@staff.startrun.invalid");
  });
});

describe("isStaffId", () => {
  it.each(["coach1", "run.staff", "a_b-c"])("%s 허용", (id) => expect(isStaffId(id)).toBe(true));

  it.each(["ab", "1coach", "Coach", "코치", "a@b.com", "coach.", "co..ach", "a".repeat(21)])("%s 거절", (id) =>
    expect(isStaffId(id)).toBe(false),
  );
});
