-- 임시 비밀번호로 만든 계정은 바꾸기 전까지 다른 화면을 쓰지 못한다.
-- 표시는 계정 스크립트(관리 키)가 켜고, 비밀번호가 실제로 바뀌면 DB가 끈다.
alter table public.profiles add column must_change_password boolean not null default false;

comment on column public.profiles.must_change_password is '임시 비밀번호 사용 중. 앱에서 직접 바꿀 수 없음';

create function public.clear_must_change_password()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set must_change_password = false where id = new.id and must_change_password;
  return new;
end;
$$;

create trigger on_auth_password_changed
  after update of encrypted_password on auth.users
  for each row
  when (old.encrypted_password is distinct from new.encrypted_password)
  execute function public.clear_must_change_password();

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
  if new.must_change_password is distinct from old.must_change_password then
    raise exception '비밀번호 변경 표시는 앱에서 바꿀 수 없습니다';
  end if;
  if new.group_id is distinct from old.group_id and not public.is_staff() then
    raise exception '그룹은 운영진만 변경할 수 있습니다';
  end if;
  return new;
end;
$$;
