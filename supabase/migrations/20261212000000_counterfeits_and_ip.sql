-- =============================================================================
-- Counterfeits, copyright and trademark protection.
--
-- * Brand checks: listings that name a commonly faked brand are flagged for
--   review (brand_flags). The seller must confirm the item is authentic.
--   Very cheap listings of luxury brands are held (suspended) until an admin
--   looks at them.
-- * IP claims: copyright and trademark owners (who may not have an Anston
--   account) can file a takedown notice from /report-ip. Admins review them
--   on /admin/ip.
-- * Strikes: each listing removed for counterfeits or IP gives the seller a
--   strike. 3 strikes in 12 months suspends the account (repeat-infringer
--   policy, required for the DMCA safe harbor).
-- * INFORM Consumers Act: admins can see high-volume sellers (200+ sales and
--   $5,000+ in 12 months) and mark when their information was verified.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Brand checks on listings
-- -----------------------------------------------------------------------------
alter table public.listings
  add column if not exists brand_flags text[] not null default '{}',
  add column if not exists authenticity_confirmed boolean not null default false,
  add column if not exists brand_reviewed_at timestamptz;

create index if not exists listings_brand_review_idx
  on public.listings (created_at desc)
  where brand_flags <> '{}' and brand_reviewed_at is null;

-- Only admins can mark a listing as reviewed. When a seller changes the
-- title or description, it needs a fresh review.
create or replace function public.guard_brand_review()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.brand_reviewed_at is distinct from old.brand_reviewed_at then
      new.brand_reviewed_at := old.brand_reviewed_at;
    end if;
    if new.title is distinct from old.title or new.description is distinct from old.description then
      new.brand_reviewed_at := null;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists listings_guard_brand_review on public.listings;
create trigger listings_guard_brand_review before update on public.listings
  for each row execute function public.guard_brand_review();

-- Email admins when a listing is held for a brand check.
create or replace function private.on_brand_hold()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  admin_id uuid;
begin
  if new.status::text = 'suspended' and new.brand_flags <> '{}'
     and (tg_op = 'INSERT' or old.status is distinct from new.status)
     and not public.is_admin() then
    for admin_id in select id from public.profiles where is_admin loop
      perform private.notify(
        admin_id,
        'Brand check: ' || left(new.title, 80),
        'A listing is waiting for a brand check',
        '"' || left(new.title, 120) || '" names ' || array_to_string(new.brand_flags, ', ')
          || ' at a price that looks too low, so it was held until someone reviews it.',
        '/admin/brands',
        'Review listing'
      );
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists listings_brand_hold_email on public.listings;
create trigger listings_brand_hold_email after insert or update of status on public.listings
  for each row execute function private.on_brand_hold();

-- -----------------------------------------------------------------------------
-- IP claims (copyright / trademark takedown notices)
-- -----------------------------------------------------------------------------
do $$ begin
  create type public.ip_claim_type as enum ('copyright', 'trademark', 'counterfeit');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ip_claim_status as enum ('open', 'actioned', 'dismissed', 'restored');
exception when duplicate_object then null; end $$;

create table if not exists public.ip_claims (
  id              uuid primary key default gen_random_uuid(),
  claim_type      public.ip_claim_type not null,
  status          public.ip_claim_status not null default 'open',
  submitted_by    uuid references public.profiles (id) on delete set null,
  owner_name      text not null check (char_length(owner_name) between 2 and 200),
  company         text check (char_length(company) <= 200),
  email           text not null check (char_length(email) between 5 and 320),
  phone           text check (char_length(phone) <= 50),
  address         text not null check (char_length(address) between 5 and 500),
  rights          text not null check (char_length(rights) between 5 and 4000),
  listing_urls    text not null check (char_length(listing_urls) between 5 and 4000),
  listing_ids     uuid[] not null default '{}',
  details         text check (char_length(details) <= 4000),
  signature       text not null check (char_length(signature) between 2 and 200),
  good_faith      boolean not null check (good_faith),
  accurate        boolean not null check (accurate),
  admin_note      text check (char_length(admin_note) <= 2000),
  resolved_by     uuid references public.profiles (id) on delete set null,
  resolved_at     timestamptz,
  created_at      timestamptz not null default now()
);

create index if not exists ip_claims_status_idx on public.ip_claims (status, created_at);

alter table public.ip_claims enable row level security;

drop policy if exists "Admins read IP claims" on public.ip_claims;
create policy "Admins read IP claims" on public.ip_claims for select using (public.is_admin());
drop policy if exists "Admins resolve IP claims" on public.ip_claims;
create policy "Admins resolve IP claims" on public.ip_claims for update
  using (public.is_admin()) with check (public.is_admin());

grant select, update on public.ip_claims to authenticated;

-- Anyone (signed in or not) files a claim through this function, which checks
-- the required statements, finds Anston listing ids in the links, limits how
-- many claims one email can send per day, and emails the admins.
create or replace function public.submit_ip_claim(
  p_claim_type text, p_owner_name text, p_company text, p_email text, p_phone text,
  p_address text, p_rights text, p_listing_urls text, p_details text, p_signature text,
  p_good_faith boolean, p_accurate boolean
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  claim_id uuid;
  ids uuid[];
  admin_id uuid;
begin
  if p_claim_type not in ('copyright', 'trademark', 'counterfeit') then
    raise exception 'bad_claim_type' using errcode = 'check_violation';
  end if;
  if not coalesce(p_good_faith, false) or not coalesce(p_accurate, false) then
    raise exception 'statements_required' using errcode = 'check_violation';
  end if;
  if p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'bad_email' using errcode = 'check_violation';
  end if;
  if (select count(*) from public.ip_claims
       where lower(email) = lower(p_email) and created_at > now() - interval '1 day') >= 10 then
    raise exception 'too_many_claims' using errcode = 'check_violation';
  end if;

  -- Listing links look like https://myanston.com/listing/<uuid>.
  select coalesce(array_agg(distinct m[1]::uuid), '{}') into ids
    from regexp_matches(p_listing_urls, '/listing/([0-9a-fA-F-]{36})', 'g') as m;
  select coalesce(array_agg(l.id), '{}') into ids from public.listings l where l.id = any (ids);

  insert into public.ip_claims (
    claim_type, submitted_by, owner_name, company, email, phone, address, rights,
    listing_urls, listing_ids, details, signature, good_faith, accurate
  ) values (
    p_claim_type::public.ip_claim_type, auth.uid(), trim(p_owner_name), nullif(trim(p_company), ''),
    lower(trim(p_email)), nullif(trim(p_phone), ''), trim(p_address), trim(p_rights),
    trim(p_listing_urls), ids, nullif(trim(p_details), ''), trim(p_signature), true, true
  ) returning id into claim_id;

  for admin_id in select id from public.profiles where is_admin loop
    perform private.notify(
      admin_id,
      'New ' || p_claim_type || ' claim from ' || left(trim(p_owner_name), 80),
      'New ' || p_claim_type || ' takedown notice',
      left(trim(p_owner_name), 120) || ' says ' || cardinality(ids)
        || ' listing(s) infringe their rights. Review it soon: acting quickly keeps Anston protected.',
      '/admin/ip',
      'Review claim'
    );
  end loop;

  return claim_id;
end;
$$;

revoke all on function public.submit_ip_claim(text, text, text, text, text, text, text, text, text, text, boolean, boolean) from public;
grant execute on function public.submit_ip_claim(text, text, text, text, text, text, text, text, text, text, boolean, boolean) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Strikes and the repeat-infringer policy
-- -----------------------------------------------------------------------------
create table if not exists public.ip_strikes (
  id          uuid primary key default gen_random_uuid(),
  seller_id   uuid not null references public.profiles (id) on delete cascade,
  listing_id  uuid references public.listings (id) on delete set null,
  source      text not null check (source in ('report', 'ip_claim', 'brand_check')),
  reason      text not null check (char_length(reason) between 2 and 500),
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);

create index if not exists ip_strikes_seller_idx on public.ip_strikes (seller_id, created_at desc);

alter table public.ip_strikes enable row level security;

drop policy if exists "Sellers see their strikes" on public.ip_strikes;
create policy "Sellers see their strikes" on public.ip_strikes for select
  using (seller_id = auth.uid() or public.is_admin());
drop policy if exists "Admins remove strikes" on public.ip_strikes;
create policy "Admins remove strikes" on public.ip_strikes for delete using (public.is_admin());

grant select, delete on public.ip_strikes to authenticated;

-- Admins add a strike here (not with a plain insert) so the seller is told
-- and the third strike in 12 months suspends the account.
create or replace function public.add_ip_strike(p_seller uuid, p_listing uuid, p_source text, p_reason text)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  strikes integer;
begin
  if not public.is_admin() then
    raise exception 'not_allowed' using errcode = 'insufficient_privilege';
  end if;
  -- One strike per listing.
  if p_listing is not null and exists (select 1 from public.ip_strikes where listing_id = p_listing) then
    return (select count(*) from public.ip_strikes where seller_id = p_seller and created_at > now() - interval '12 months');
  end if;

  insert into public.ip_strikes (seller_id, listing_id, source, reason, created_by)
  values (p_seller, p_listing, p_source, left(p_reason, 500), auth.uid());

  select count(*) into strikes from public.ip_strikes
   where seller_id = p_seller and created_at > now() - interval '12 months';

  if strikes >= 3 then
    update public.profiles set is_suspended = true where id = p_seller;
    update public.listings set status = 'removed'
     where seller_id = p_seller and status::text in ('active', 'paused', 'draft');
    perform private.notify(
      p_seller,
      'Your Anston account was suspended',
      'Your account was suspended',
      'We removed another of your listings for counterfeits or for using someone else''s copyright or trademark. '
        || 'That is your third strike in 12 months, so your account is suspended. If you think this is a mistake, email support@myanston.com.',
      '/account',
      'Your account'
    );
  else
    perform private.notify(
      p_seller,
      'Warning: strike ' || strikes || ' of 3 on your Anston account',
      'You got strike ' || strikes || ' of 3',
      'We removed a listing because: ' || left(p_reason, 300) || '. '
        || 'Anston doesn''t allow counterfeits or anything that uses someone else''s copyright or trademark. '
        || '3 strikes in 12 months closes your account. If you think this is a mistake, email support@myanston.com.',
      '/account/selling',
      'Your listings'
    );
  end if;

  return strikes;
end;
$$;

revoke all on function public.add_ip_strike(uuid, uuid, text, text) from public, anon;
grant execute on function public.add_ip_strike(uuid, uuid, text, text) to authenticated;

-- -----------------------------------------------------------------------------
-- INFORM Consumers Act: high-volume sellers
-- -----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists inform_verified_at timestamptz,
  add column if not exists inform_note text check (char_length(inform_note) <= 1000);

-- Only admins can set these.
create or replace function public.guard_inform_fields()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.inform_verified_at := old.inform_verified_at;
    new.inform_note := old.inform_note;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_inform on public.profiles;
create trigger profiles_guard_inform before update on public.profiles
  for each row execute function public.guard_inform_fields();

-- Sellers with paid sales in the last 12 months, busiest first. The law's
-- thresholds: 200+ sales and $5,000+ gross (verify their info, and have them
-- certify it every year); $20,000+ gross (also show buyers their contact info).
-- Gross counts USD orders only.
create or replace function public.inform_sellers(p_min_sales integer default 100)
returns table (
  seller_id uuid, username text, sales bigint, gross_usd_cents bigint,
  payouts_enabled boolean, inform_verified_at timestamptz, inform_note text
)
language sql stable security definer set search_path = public as $$
  select p.id, p.username, count(o.id),
         coalesce(sum(o.subtotal_cents + o.shipping_cents) filter (where o.currency = 'USD'), 0)::bigint,
         coalesce(pa.payouts_enabled, false), p.inform_verified_at, p.inform_note
    from public.orders o
    join public.profiles p on p.id = o.seller_id
    left join public.payout_accounts pa on pa.user_id = p.id
   where public.is_admin()
     and o.status::text in ('paid', 'fulfilled', 'completed')
     and o.paid_at > now() - interval '12 months'
   group by p.id, p.username, pa.payouts_enabled, p.inform_verified_at, p.inform_note
  having count(o.id) >= greatest(p_min_sales, 1)
   order by count(o.id) desc
   limit 500;
$$;

revoke all on function public.inform_sellers(integer) from public, anon;
grant execute on function public.inform_sellers(integer) to authenticated;

revoke all on all functions in schema private from public, anon, authenticated;
