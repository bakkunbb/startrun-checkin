-- 멤버 프로필 + 등급(준회원/정회원) + 회비 납부 확인

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  role text not null default 'member' check (role in ('member', 'staff')),
  grade text not null default 'associate' check (grade in ('associate', 'active')),
  created_at timestamptz not null default now()
);

comment on column public.profiles.role is '권한 범위: member(일반) / staff(운영진·코치)';
comment on column public.profiles.grade is '회비 등급: associate(준회원) / active(정회원). 분기 자동 계산 전까지는 staff가 직접 설정';

-- auth.users에 새 계정이 생기면 profiles 행을 자동 생성
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- role/grade는 staff만 바꿀 수 있도록 보호 (본인이 직접 못 올리게)
create function public.is_staff()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'staff'
  );
$$;

create function public.protect_profile_role_grade()
returns trigger
language plpgsql
as $$
begin
  if (new.role is distinct from old.role or new.grade is distinct from old.grade)
    and not public.is_staff() then
    raise exception 'role/grade는 운영진만 변경할 수 있습니다';
  end if;
  return new;
end;
$$;

create trigger protect_profile_role_grade
  before update on public.profiles
  for each row execute function public.protect_profile_role_grade();

alter table public.profiles enable row level security;

create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

create policy "profiles_update_own_or_staff"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id or public.is_staff())
  with check (auth.uid() = id or public.is_staff());

-- 분기 회비 납부 확인 (이력). 운영진이 계좌 입금 확인 후 기록
create table public.dues_payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles (id) on delete cascade,
  quarter text not null,
  confirmed_by uuid not null references public.profiles (id),
  confirmed_at timestamptz not null default now(),
  note text,
  unique (member_id, quarter)
);

comment on column public.dues_payments.quarter is '예: 2026-Q1. 분기 경계 정의가 아직 미확정이라 자유 텍스트로 둠';

-- 회비 확인이 들어오면 해당 멤버를 정회원으로 갱신
create function public.sync_grade_on_dues_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set grade = 'active' where id = new.member_id;
  return new;
end;
$$;

create trigger sync_grade_on_dues_payment
  after insert on public.dues_payments
  for each row execute function public.sync_grade_on_dues_payment();

alter table public.dues_payments enable row level security;

create policy "dues_payments_select_own_or_staff"
  on public.dues_payments for select
  to authenticated
  using (member_id = auth.uid() or public.is_staff());

create policy "dues_payments_insert_staff_only"
  on public.dues_payments for insert
  to authenticated
  with check (public.is_staff());

create policy "dues_payments_update_staff_only"
  on public.dues_payments for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "dues_payments_delete_staff_only"
  on public.dues_payments for delete
  to authenticated
  using (public.is_staff());
