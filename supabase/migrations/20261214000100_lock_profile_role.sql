-- 역할(role)은 앱에서 바꿀 수 없다. 운영진 지정은 개발자만 관리 키·DB 콘솔로 한다.
-- 로그인한 앱 사용자는 auth.uid()가 있고, 관리 키·콘솔은 없다.
-- "운영진이 한 명도 없으면 누구나 허용"하던 예외는 없앤다.
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if new.role is distinct from old.role then
    raise exception '역할은 앱에서 바꿀 수 없습니다';
  end if;
  if new.group_id is distinct from old.group_id and not public.is_staff() then
    raise exception '그룹은 운영진만 변경할 수 있습니다';
  end if;
  return new;
end;
$$;
