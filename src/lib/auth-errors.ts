import type { AuthError } from "@supabase/supabase-js";

/** Supabase 인증 오류를 사용자에게 보여줄 한국어 문장으로 */
export function authErrorMessage(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "아이디(이메일) 또는 비밀번호가 맞지 않아요.";
    case "email_not_confirmed":
      return "이메일 인증이 아직 안 됐어요. 메일함의 인증 링크를 눌러주세요.";
    case "user_already_exists":
    case "email_exists":
      return "이미 가입된 이메일이에요. 로그인해 주세요.";
    case "weak_password":
      return "비밀번호가 너무 짧거나 쉬워요. 6자 이상으로 정해주세요.";
    case "same_password":
      return "지금 비밀번호와 다른 비밀번호를 정해 주세요.";
    case "email_address_invalid":
      return "이메일 주소를 다시 확인해 주세요.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "요청이 많아 잠시 막혔어요. 몇 분 뒤에 다시 시도해 주세요.";
    default:
      return "문제가 생겼어요. 잠시 뒤에 다시 시도해 주세요.";
  }
}
