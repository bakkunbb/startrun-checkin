-- session_slots는 읽기 전용이어야 한다.
-- 단일 테이블 뷰라 쓰기가 가능하고, 소유자 권한(security_invoker = false)으로 실행돼 RLS를 건너뛴다.
-- 처음 만들 때 anon만 회수해서 authenticated에 기본 권한(insert/update/delete)이 남아 있었다.
revoke all on public.session_slots from authenticated;
grant select on public.session_slots to authenticated;
