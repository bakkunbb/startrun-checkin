-- 체크인 가능 시간을 "시작 시각 기준 ±1시간"으로 단순화 (ends_at 기준 계산 제거)
create or replace function public.check_in(p_session_id uuid, p_token text)
returns public.attendances
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session public.training_sessions;
  v_token text;
  v_row public.attendances;
begin
  select * into v_session from public.training_sessions where id = p_session_id;
  if v_session is null then
    raise exception '존재하지 않는 훈련 스케줄입니다';
  end if;

  select token into v_token from public.session_checkin_tokens where session_id = p_session_id;
  if v_token is null or v_token <> p_token then
    raise exception '체크인 코드가 올바르지 않습니다';
  end if;

  if not (public.is_active_member() or public.is_staff()) then
    raise exception '정회원만 체크인할 수 있습니다';
  end if;

  if now() < v_session.starts_at - interval '1 hour'
     or now() > v_session.starts_at + interval '1 hour' then
    raise exception '체크인 가능한 시간이 아닙니다';
  end if;

  insert into public.attendances (session_id, member_id)
  values (p_session_id, auth.uid())
  on conflict (session_id, member_id) do update set checked_in_at = attendances.checked_in_at
  returning * into v_row;

  return v_row;
end;
$$;
