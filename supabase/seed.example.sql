-- 가족 구성원 처음 등록 예시 (schema.sql 다음에 한 번만 실행)
-- 실제 가족 이름으로 바꿔서 Supabase SQL Editor에서만 실행하세요. 이 파일에는 실제 이름을 저장하지 마세요(공개 저장소).
insert into public.members (name, relation, sort_order) values
  ('이름1', '할머니', 10),
  ('이름2', '아빠',   20),
  ('이름3', '엄마',   30);
