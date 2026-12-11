// 분기 계산 (DB의 quarter_of / can_request_quarter와 같은 규칙, 한국 시간 기준)
// 분기: 1~3 / 4~6 / 7~9 / 10~12월. 승인 요청은 분기 시작 1개월 전 ~ 분기 끝

function kstToday(): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(new Date());
  const n = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { y: n("year"), m: n("month"), d: n("day") };
}

const parse = (q: string) => {
  const [y, n] = q.split("-Q").map(Number);
  return { y, n };
};
const ymd = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export function currentQuarter() {
  const { y, m } = kstToday();
  return `${y}-Q${Math.ceil(m / 3)}`;
}

export function nextQuarter(q: string) {
  const { y, n } = parse(q);
  return n === 4 ? `${y + 1}-Q1` : `${y}-Q${n + 1}`;
}

/** "2026년 4분기 (10~12월)" */
export function quarterLabel(q: string) {
  const { y, n } = parse(q);
  const first = (n - 1) * 3 + 1;
  return `${y}년 ${n}분기 (${first}~${first + 2}월)`;
}

/** 승인 요청 가능 기간이면 true */
export function canRequestQuarter(q: string) {
  const { y, n } = parse(q);
  const startMonth = (n - 1) * 3 + 1;
  const openY = startMonth === 1 ? y - 1 : y;
  const openM = startMonth === 1 ? 12 : startMonth - 1;
  const endM = startMonth + 2;
  const lastDay = new Date(Date.UTC(y, endM, 0)).getUTCDate();
  const t = kstToday();
  const today = ymd(t.y, t.m, t.d);
  return today >= ymd(openY, openM, 1) && today <= ymd(y, endM, lastDay);
}

/** 승인 요청이 열리는 날 "12월 1일" — 아직 모집 전인 다음 분기 안내용 */
export function requestOpensLabel(q: string) {
  const { n } = parse(q);
  const startMonth = (n - 1) * 3 + 1;
  return `${startMonth === 1 ? 12 : startMonth - 1}월 1일`;
}
