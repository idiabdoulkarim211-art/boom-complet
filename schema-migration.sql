-- =============================================
-- BOOM migration SAFE (if not exists) — ne supprime rien
-- Tables trouvées dans le code JS :
--   profiles, posts, likes, comments, follows, conversations, reports, media(bucket)
-- =============================================

-- 1) PROFILS + role admin
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  full_name text,
  avatar_url text,
  bio text default '',
  website text default '',
  preferred_lang text default 'fr',
  role text default 'user',
  is_admin boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.profiles add column if not exists role text default 'user';
alter table public.profiles add column if not exists is_admin boolean default false;
alter table public.profiles add column if not exists updated_at timestamptz default now();

-- 2) POSTS
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  media_url text,
  image_url text,
  media_type text default 'image',
  caption text default '',
  likes_count integer default 0 not null,
  comments_count integer default 0 not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.posts add column if not exists updated_at timestamptz default now();

-- 3) LIKES
create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique(post_id, user_id)
);

-- 4) COMMENTS
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  body text not null,
  created_at timestamptz default now()
);

-- 5) FOLLOWS
create table if not exists public.follows (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid references public.profiles(id) on delete cascade not null,
  following_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique(follower_id, following_id)
);
-- anti self-follow (ignore if exists)
do $$ begin
  alter table public.follows add constraint no_self_follow check (follower_id <> following_id);
exception when duplicate_object then null;
end $$;

-- 6) CONVERSATIONS (utilisé dans le code)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_a uuid references public.profiles(id) on delete cascade,
  user_b uuid references public.profiles(id) on delete cascade,
  last_message text default '',
  updated_at timestamptz default now(),
  created_at timestamptz default now()
);

-- 7) REPORTS (admin)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  target_type text,
  target_id text,
  reason text,
  status text default 'open',
  created_at timestamptz default now()
);

-- ========== updated_at trigger ==========
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_posts_updated on public.posts;
create trigger trg_posts_updated
  before update on public.posts
  for each row execute function public.set_updated_at();

-- ========== counters (only triggers) ==========
create or replace function public.trg_likes_count()
returns trigger language plpgsql security definer as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set likes_count = likes_count + 1 where id = new.post_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.posts set likes_count = greatest(likes_count - 1, 0) where id = old.post_id;
    return old;
  end if;
  return null;
end $$;

drop trigger if exists likes_count_ai on public.likes;
create trigger likes_count_ai after insert on public.likes
  for each row execute function public.trg_likes_count();
drop trigger if exists likes_count_ad on public.likes;
create trigger likes_count_ad after delete on public.likes
  for each row execute function public.trg_likes_count();

create or replace function public.trg_comments_count()
returns trigger language plpgsql security definer as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set comments_count = comments_count + 1 where id = new.post_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.posts set comments_count = greatest(comments_count - 1, 0) where id = old.post_id;
    return old;
  end if;
  return null;
end $$;

drop trigger if exists comments_count_ai on public.comments;
create trigger comments_count_ai after insert on public.comments
  for each row execute function public.trg_comments_count();
drop trigger if exists comments_count_ad on public.comments;
create trigger comments_count_ad after delete on public.comments
  for each row execute function public.trg_comments_count();

-- Bloque modification manuelle des compteurs (sauf via security definer triggers)
create or replace function public.protect_post_counters()
returns trigger language plpgsql as $$
begin
  if new.likes_count is distinct from old.likes_count
     and current_setting('role', true) is distinct from 'service_role' then
    -- allow only if called from our triggers (security definer runs as owner)
    if session_user = current_user then
      new.likes_count := old.likes_count;
    end if;
  end if;
  if new.comments_count is distinct from old.comments_count
     and current_setting('role', true) is distinct from 'service_role' then
    if session_user = current_user then
      new.comments_count := old.comments_count;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists protect_counters on public.posts;
create trigger protect_counters
  before update on public.posts
  for each row execute function public.protect_post_counters();

-- ========== handle_new_user (username clean + unique) ==========
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  base_name text;
  final_name text;
  n int := 0;
begin
  base_name := lower(coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1), 'user'));
  base_name := regexp_replace(base_name, '[^a-z0-9_]', '', 'g');
  if base_name is null or base_name = '' then
    base_name := 'user_' || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;
  final_name := base_name;
  while exists(select 1 from public.profiles where username = final_name) loop
    n := n + 1;
    final_name := base_name || '_' || (1000 + floor(random()*9000)::int);
    if n > 20 then
      final_name := 'user_' || substr(replace(new.id::text, '-', ''), 1, 10);
      exit;
    end if;
  end loop;

  insert into public.profiles (id, username, full_name, avatar_url)
  values (
    new.id,
    final_name,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    null
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ========== INDEX ==========
create index if not exists idx_posts_user on public.posts(user_id);
create index if not exists idx_posts_created on public.posts(created_at desc);
create index if not exists idx_likes_user on public.likes(user_id);
create index if not exists idx_likes_post on public.likes(post_id);
create index if not exists idx_comments_user on public.comments(user_id);
create index if not exists idx_comments_post on public.comments(post_id);
create index if not exists idx_comments_created on public.comments(created_at desc);
create index if not exists idx_follows_follower on public.follows(follower_id);
create index if not exists idx_follows_following on public.follows(following_id);
create index if not exists idx_conversations_users on public.conversations(user_a, user_b);
create index if not exists idx_reports_created on public.reports(created_at desc);

-- ========== RLS ==========
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;
alter table public.conversations enable row level security;
alter table public.reports enable row level security;

-- Profiles
drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone" on public.profiles for select using (true);
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);

-- Posts
drop policy if exists "Posts are viewable by everyone" on public.posts;
create policy "Posts are viewable by everyone" on public.posts for select using (true);
drop policy if exists "Users can insert own posts" on public.posts;
create policy "Users can insert own posts" on public.posts for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own posts" on public.posts;
create policy "Users can update own posts" on public.posts for update using (auth.uid() = user_id);
drop policy if exists "Users can delete own posts" on public.posts;
create policy "Users can delete own posts" on public.posts for delete using (auth.uid() = user_id);

-- Likes
drop policy if exists "Likes are viewable by everyone" on public.likes;
create policy "Likes are viewable by everyone" on public.likes for select using (true);
drop policy if exists "Users can like" on public.likes;
create policy "Users can like" on public.likes for insert with check (auth.uid() = user_id);
drop policy if exists "Users can unlike" on public.likes;
create policy "Users can unlike" on public.likes for delete using (auth.uid() = user_id);

-- Comments
drop policy if exists "Comments are viewable by everyone" on public.comments;
create policy "Comments are viewable by everyone" on public.comments for select using (true);
drop policy if exists "Users can insert own comments" on public.comments;
create policy "Users can insert own comments" on public.comments for insert with check (auth.uid() = user_id);
drop policy if exists "Users can delete own comments" on public.comments;
create policy "Users can delete own comments" on public.comments for delete using (auth.uid() = user_id);
drop policy if exists "Users can update own comments" on public.comments;
create policy "Users can update own comments" on public.comments for update using (auth.uid() = user_id);

-- Follows
drop policy if exists "Follows are viewable by everyone" on public.follows;
create policy "Follows are viewable by everyone" on public.follows for select using (true);
drop policy if exists "Users can follow" on public.follows;
create policy "Users can follow" on public.follows for insert with check (auth.uid() = follower_id and follower_id <> following_id);
drop policy if exists "Users can unfollow" on public.follows;
create policy "Users can unfollow" on public.follows for delete using (auth.uid() = follower_id);

-- Conversations
drop policy if exists "Users see own conversations" on public.conversations;
create policy "Users see own conversations" on public.conversations for select using (auth.uid() = user_a or auth.uid() = user_b);
drop policy if exists "Users create conversations" on public.conversations;
create policy "Users create conversations" on public.conversations for insert with check (auth.uid() = user_a or auth.uid() = user_b);
drop policy if exists "Users update own conversations" on public.conversations;
create policy "Users update own conversations" on public.conversations for update using (auth.uid() = user_a or auth.uid() = user_b);

-- Reports
drop policy if exists "Users insert reports" on public.reports;
create policy "Users insert reports" on public.reports for insert with check (auth.uid() = reporter_id);
drop policy if exists "Users see own reports" on public.reports;
create policy "Users see own reports" on public.reports for select using (auth.uid() = reporter_id);

-- ========== STORAGE media ==========
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media', 'media', true,
  52428800,
  array['image/jpeg','image/png','image/webp','image/heic','video/mp4','video/quicktime']
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can view media" on storage.objects;
create policy "Anyone can view media" on storage.objects for select using (bucket_id = 'media');

drop policy if exists "Authenticated users can upload media" on storage.objects;
drop policy if exists "Users upload own folder" on storage.objects;
create policy "Users upload own folder" on storage.objects for insert with check (
  bucket_id = 'media'
  and auth.role() = 'authenticated'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users update own media" on storage.objects;
create policy "Users update own media" on storage.objects for update using (
  bucket_id = 'media' and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "Users delete own media" on storage.objects;
create policy "Users delete own media" on storage.objects for delete using (
  bucket_id = 'media' and auth.uid()::text = (storage.foldername(name))[1]
);

-- ========== WALLET & WITHDRAWALS & SUPPORT & SAVES ==========
create table if not exists public.wallet (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance numeric default 0 not null,
  total_earned numeric default 0 not null,
  updated_at timestamptz default now()
);

create table if not exists public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  amount numeric not null,
  method text not null,
  account text,
  status text default 'pending',
  created_at timestamptz default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  category text,
  title text,
  body text,
  status text default 'open',
  created_at timestamptz default now()
);

create table if not exists public.saves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  post_id uuid references public.posts(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique(user_id, post_id)
);

alter table public.wallet enable row level security;
alter table public.withdrawals enable row level security;
alter table public.support_tickets enable row level security;
alter table public.saves enable row level security;

drop policy if exists "Users see own wallet" on public.wallet;
create policy "Users see own wallet" on public.wallet for select using (auth.uid() = user_id);

drop policy if exists "Users see own withdrawals" on public.withdrawals;
create policy "Users see own withdrawals" on public.withdrawals for select using (auth.uid() = user_id);
drop policy if exists "Users insert withdrawals" on public.withdrawals;
create policy "Users insert withdrawals" on public.withdrawals for insert with check (auth.uid() = user_id);

drop policy if exists "Users see own tickets" on public.support_tickets;
create policy "Users see own tickets" on public.support_tickets for select using (auth.uid() = user_id);
drop policy if exists "Users insert tickets" on public.support_tickets;
create policy "Users insert tickets" on public.support_tickets for insert with check (auth.uid() = user_id);

drop policy if exists "Users see own saves" on public.saves;
create policy "Users see own saves" on public.saves for select using (auth.uid() = user_id);
drop policy if exists "Users insert saves" on public.saves;
create policy "Users insert saves" on public.saves for insert with check (auth.uid() = user_id);
drop policy if exists "Users delete saves" on public.saves;
create policy "Users delete saves" on public.saves for delete using (auth.uid() = user_id);

create index if not exists idx_withdrawals_user on public.withdrawals(user_id, created_at desc);
create index if not exists idx_saves_user on public.saves(user_id);
create index if not exists idx_tickets_user on public.support_tickets(user_id);

-- ========== VUES / GAINS / STORIES / MESSAGES / NOTIFS ==========
create table if not exists public.post_views (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete cascade not null,
  viewer_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique(post_id, viewer_id)
);

create table if not exists public.app_settings (
  key text primary key,
  value text,
  updated_at timestamptz default now()
);
insert into public.app_settings (key, value) values ('view_reward_fcfa', '0')
on conflict (key) do nothing;

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  media_url text not null,
  created_at timestamptz default now(),
  expires_at timestamptz default (now() + interval '24 hours')
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references public.conversations(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete cascade,
  body text,
  created_at timestamptz default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  from_user uuid references public.profiles(id) on delete set null,
  type text,
  body text,
  read boolean default false,
  created_at timestamptz default now()
);

alter table public.post_views enable row level security;
alter table public.stories enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.app_settings enable row level security;

drop policy if exists "Users insert own views" on public.post_views;
create policy "Users insert own views" on public.post_views for insert with check (auth.uid() = viewer_id);
drop policy if exists "Users see own views" on public.post_views;
create policy "Users see own views" on public.post_views for select using (auth.uid() = viewer_id);

drop policy if exists "Stories public read" on public.stories;
create policy "Stories public read" on public.stories for select using (true);
drop policy if exists "Users insert own stories" on public.stories;
create policy "Users insert own stories" on public.stories for insert with check (auth.uid() = user_id);

drop policy if exists "Users see messages" on public.messages;
create policy "Users see messages" on public.messages for select using (true);
drop policy if exists "Users send messages" on public.messages;
create policy "Users send messages" on public.messages for insert with check (auth.uid() = sender_id);

drop policy if exists "Users see own notifs" on public.notifications;
create policy "Users see own notifs" on public.notifications for select using (auth.uid() = user_id);

drop policy if exists "Settings readable" on public.app_settings;
create policy "Settings readable" on public.app_settings for select using (true);

create index if not exists idx_post_views_post on public.post_views(post_id);
create index if not exists idx_stories_user on public.stories(user_id);
create index if not exists idx_messages_conv on public.messages(conversation_id, created_at);

-- ========== WALLET AUTO : règles propriétaire ==========
-- 1000 vues = 200 FCFA → 0.2 FCFA / vue
-- 1 vue / personne / vidéo / jour
-- réglable sans code via app_settings.view_reward_fcfa

alter table public.post_views add column if not exists view_date date default (timezone('Africa/Niamey', now()))::date;

-- unique journalier (drop ancien unique si besoin)
do $$ begin
  alter table public.post_views drop constraint if exists post_views_post_id_viewer_id_key;
exception when undefined_object then null;
end $$;

do $$ begin
  alter table public.post_views add constraint post_views_once_per_day unique (post_id, viewer_id, view_date);
exception when duplicate_object then null;
end $$;

insert into public.app_settings (key, value) values ('view_reward_fcfa', '0.2')
on conflict (key) do update set value = excluded.value;

-- Crédit atomique côté serveur (recommandé)
create or replace function public.credit_creator_view(p_creator_id uuid, p_amount numeric)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_creator_id is null or p_amount is null or p_amount <= 0 then
    return;
  end if;
  insert into public.wallet (user_id, balance, total_earned, updated_at)
  values (p_creator_id, p_amount, p_amount, now())
  on conflict (user_id) do update set
    balance = public.wallet.balance + excluded.balance,
    total_earned = public.wallet.total_earned + excluded.total_earned,
    updated_at = now();
end;
$$;

revoke all on function public.credit_creator_view(uuid, numeric) from public;
grant execute on function public.credit_creator_view(uuid, numeric) to authenticated;
