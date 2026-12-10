-- staff가 한 명도 없으면 아무나 자기 자신을 staff로 바꿀 수 있게 예외를 둔다.
-- (role/grade는 staff만 바꿀 수 있는데, 최초 staff를 만들 방법이 없었음 — 부트스트랩용)
create or replace function public.protect_profile_role_grade()
returns trigger
language plpgsql
as $$
begin
  if (new.role is distinct from old.role
      or new.grade is distinct from old.grade
      or new.group_id is distinct from old.group_id)
    and not public.is_staff()
    and exists (select 1 from public.profiles where role = 'staff') then
    raise exception 'role/grade/group_id는 운영진만 변경할 수 있습니다';
  end if;
  return new;
end;
$$;
