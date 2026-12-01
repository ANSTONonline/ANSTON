-- =============================================================================
-- Block and report people from a conversation.
--
-- * Anyone can block another member. While either of them has blocked the
--   other, neither can send a message or start a new conversation.
-- * Members can report a person (not just a listing). Reports about people
--   show up on the admin Reports page, and admins get an email.
-- (App Store and Google Play require both for apps where people message.)
-- =============================================================================

create table if not exists public.user_blocks (
  blocker_id  uuid not null references public.profiles (id) on delete cascade,
  blocked_id  uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index if not exists user_blocks_blocked_idx on public.user_blocks (blocked_id);

alter table public.user_blocks enable row level security;

drop policy if exists "Members see their blocks" on public.user_blocks;
create policy "Members see their blocks" on public.user_blocks for select
  using (blocker_id = auth.uid());
drop policy if exists "Members block" on public.user_blocks;
create policy "Members block" on public.user_blocks for insert
  with check (blocker_id = auth.uid());
drop policy if exists "Members unblock" on public.user_blocks;
create policy "Members unblock" on public.user_blocks for delete
  using (blocker_id = auth.uid());

grant select, insert, delete on public.user_blocks to authenticated;

-- True when either person has blocked the other. Only answers for the
-- signed-in member's own pairs, so it can't be used to snoop on others.
create or replace function public.blocked_between(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() in (a, b) and exists (
    select 1 from public.user_blocks
     where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;
revoke all on function public.blocked_between(uuid, uuid) from public, anon;
grant execute on function public.blocked_between(uuid, uuid) to authenticated;

-- For the conversation page: has the other person blocked me? (Without saying
-- more than that.)
create or replace function public.blocked_by(p_other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_blocks where blocker_id = p_other and blocked_id = auth.uid()
  );
$$;
revoke all on function public.blocked_by(uuid) from public, anon;
grant execute on function public.blocked_by(uuid) to authenticated;

-- No new messages while blocked (restrictive: applies on top of the existing rules).
drop policy if exists "No messages when blocked" on public.messages;
create policy "No messages when blocked" on public.messages as restrictive for insert
  with check (
    not exists (
      select 1 from public.conversations c
       where c.id = conversation_id
         and public.blocked_between(c.buyer_id, c.seller_id)
    )
  );

-- No new conversations while blocked.
drop policy if exists "No conversations when blocked" on public.conversations;
create policy "No conversations when blocked" on public.conversations as restrictive for insert
  with check (not public.blocked_between(buyer_id, seller_id));

-- Reports about a person: tell admins who was reported.
create or replace function private.on_new_report()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  admin_id uuid;
begin
  for admin_id in select id from public.profiles where is_admin loop
    if new.listing_id is null then
      perform private.notify(
        admin_id,
        'New report: ' || replace(new.reason::text, '_', ' '),
        'A member was reported',
        private.username_of(new.reporter_id) || ' reported ' || private.username_of(new.reported_user_id)
          || ' for: ' || replace(new.reason::text, '_', ' ') || '.',
        '/admin',
        'Review reports'
      );
    else
      perform private.notify(
        admin_id,
        'New report: ' || replace(new.reason::text, '_', ' '),
        'A listing was reported',
        private.username_of(new.reporter_id) || ' reported "'
          || coalesce(private.title_of(new.listing_id), 'a listing') || '" for: '
          || replace(new.reason::text, '_', ' ') || '.',
        '/admin',
        'Review reports'
      );
    end if;
  end loop;
  return new;
end;
$$;

revoke all on function private.on_new_report() from public, anon, authenticated;
