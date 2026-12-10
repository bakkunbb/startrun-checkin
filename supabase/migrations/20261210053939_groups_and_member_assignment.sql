-- 페이스 그룹(고정, 운영진이 가끔 조정)

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

alter table public.groups enable row level security;

create policy "groups_select_authenticated"
  on public.groups for select
  to authenticated
  using (true);

create policy "groups_insert_staff_only"
  on public.groups for insert
  to authenticated
  with check (public.is_staff());

create policy "groups_update_staff_only"
  on public.groups for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "groups_delete_staff_only"
  on public.groups for delete
  to authenticated
  using (public.is_staff());

alter table public.profiles add column group_id uuid references public.groups (id);

comment on column public.profiles.group_id is '고정 소속 그룹 (페이스 조). staff가 가끔 조정';

-- role/grade에 더해 group_id도 본인이 못 바꾸고 staff만 바꾸도록 보호 범위 확장
create or replace function public.protect_profile_role_grade()
returns trigger
language plpgsql
as $$
begin
  if (new.role is distinct from old.role
      or new.grade is distinct from old.grade
      or new.group_id is distinct from old.group_id)
    and not public.is_staff() then
    raise exception 'role/grade/group_id는 운영진만 변경할 수 있습니다';
  end if;
  return new;
end;
$$;
