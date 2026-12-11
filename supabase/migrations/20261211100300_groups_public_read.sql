-- 가입 화면에서 "예상 배정 그룹"을 미리 보여주려면 로그인 전에도 그룹 기준을 읽어야 한다.
-- 그룹 이름·10km 기준 기록은 민감한 정보가 아니므로 공개 읽기를 허용한다 (쓰기는 여전히 운영진만).
create policy "groups_select_anon"
  on public.groups for select to anon
  using (true);
