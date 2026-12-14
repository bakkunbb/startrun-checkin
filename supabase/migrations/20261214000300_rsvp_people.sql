-- 참석 명단용: 참석 신청한 사람의 이름·그룹만. 정회원·운영진에게만 보인다.
-- profiles 읽기를 본인·운영진으로 좁히기(다음 마이그레이션) 전에 앱이 이 뷰를 쓰도록 한다.
-- 뷰 소유자 권한으로 읽어 profiles RLS를 우회하므로 조건을 뷰에 두고 읽기 전용으로 한다.
create view public.rsvp_people
with (security_invoker = false) as
  select r.session_id, r.member_id, s.starts_at, p.name, p.group_id
  from public.rsvps r
  join public.training_sessions s on s.id = r.session_id
  join public.profiles p on p.id = r.member_id
  where public.is_active_member() or public.is_staff();

revoke all on public.rsvp_people from anon, authenticated;
grant select on public.rsvp_people to authenticated;
