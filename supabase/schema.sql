-- 우리 가족 홈: Supabase SQL Editor에 통째로 붙여 넣고 Run 하세요.
-- (이미 예전 버전을 실행했다면 아래 'alter table posts drop constraint' 줄도 함께 실행돼서 새 종류가 추가돼요.)
-- 가입은 막아 두고(초대받은 가족만 로그인), 로그인한 사람만 읽고 쓸 수 있게 합니다.

-- 1) 글쓴이 이름
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

-- 2) 가족 구성원 + 응급 카드 정보
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  relation text, birth date, blood text,
  allergy text, conditions text, meds text, doctor text, contact text, notice text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.members add column if not exists sort_order int;  -- 첫 화면에 나오는 순서

-- 3) 모든 글 (사진·영상, 병원 기록, 맛집·볼거리, 우리 기록)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('photo','health','place','diary','notice','history','insurance','event','checkin','post')),
  title text, date date,
  member_id uuid references public.members(id) on delete set null,
  data jsonb not null default '{}'::jsonb,   -- 종류별 나머지 항목
  media jsonb not null default '[]'::jsonb,  -- [{path, type}]
  author_name text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
alter table public.posts drop constraint if exists posts_kind_check;
alter table public.posts add constraint posts_kind_check check (kind in ('photo','health','place','diary','notice','history','insurance','event','checkin','post'));
create index if not exists posts_kind_date on public.posts (kind, date desc);
create index if not exists posts_member on public.posts (member_id);

-- 4) 맛집·볼거리 가족별 별점 (한 사람당 한 장소에 하나)
create table if not exists public.ratings (
  id text primary key,                       -- '<post_id>_<rater_id>'
  post_id uuid not null references public.posts(id) on delete cascade,
  rater_id uuid not null references auth.users(id) on delete cascade,
  rater_name text,
  stars int not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  unique (post_id, rater_id)
);

-- 보안 규칙: 로그인한 가족만
alter table public.profiles enable row level security;
alter table public.members  enable row level security;
alter table public.posts    enable row level security;

drop policy if exists "family read profiles" on public.profiles;
create policy "family read profiles" on public.profiles for select to authenticated using (true);
drop policy if exists "own profile write" on public.profiles;
create policy "own profile write" on public.profiles for all to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "family all members" on public.members;
create policy "family all members" on public.members for all to authenticated using (true) with check (true);

alter table public.ratings enable row level security;
drop policy if exists "family read ratings" on public.ratings;
create policy "family read ratings" on public.ratings for select to authenticated using (true);
drop policy if exists "own ratings write" on public.ratings;
create policy "own ratings write" on public.ratings for all to authenticated using (rater_id = auth.uid()) with check (rater_id = auth.uid());

drop policy if exists "family all posts" on public.posts;
create policy "family all posts" on public.posts for all to authenticated using (true) with check (true);

-- 실시간 반영 (다른 가족이 올리면 바로 보이게)
do $$ begin
  alter publication supabase_realtime add table public.posts, public.members, public.ratings;
exception when duplicate_object then null; end $$;

-- 사진·영상 저장소: 비공개 버킷, 파일당 50MB
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

drop policy if exists "family read media" on storage.objects;
create policy "family read media" on storage.objects for select to authenticated using (bucket_id = 'media');
drop policy if exists "family upload media" on storage.objects;
create policy "family upload media" on storage.objects for insert to authenticated with check (bucket_id = 'media');
drop policy if exists "family delete media" on storage.objects;
create policy "family delete media" on storage.objects for delete to authenticated using (bucket_id = 'media');


-- 게시글 댓글·좋아요·투표 (글쓰기 게시판)
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  body text not null check (char_length(body) <= 1000),
  author_name text,
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now()
);
create table if not exists public.reactions (
  id text primary key,
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  user_name text,
  kind text not null,
  value text,
  created_at timestamptz not null default now()
);
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
drop policy if exists "family read comments" on public.comments;
create policy "family read comments" on public.comments for select to authenticated using (true);
drop policy if exists "family write comments" on public.comments;
create policy "family write comments" on public.comments for insert to authenticated with check (created_by = auth.uid());
drop policy if exists "own delete comments" on public.comments;
create policy "own delete comments" on public.comments for delete to authenticated using (created_by = auth.uid());
drop policy if exists "family read reactions" on public.reactions;
create policy "family read reactions" on public.reactions for select to authenticated using (true);
drop policy if exists "own reactions" on public.reactions;
create policy "own reactions" on public.reactions for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
do $$ begin
  alter publication supabase_realtime add table public.comments;
exception when others then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.reactions;
exception when others then null; end $$;
