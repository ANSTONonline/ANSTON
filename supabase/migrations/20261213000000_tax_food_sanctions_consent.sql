-- =============================================================================
-- Sales tax, homemade food, sanctioned countries, and marketing consent.
--
-- * Sales tax: as a Texas "marketplace provider", Anston collects sales tax at
--   checkout (Stripe Tax). The tax is saved on the order and is NOT sent to
--   the seller: Anston files and pays it.
-- * Homemade food is local only: it can't be shipped, only picked up or
--   delivered in person (most states' cottage food laws stop at the state
--   line, and some, like Texas, require personal delivery).
-- * No listings or accounts in places under full U.S. sanctions.
-- * Marketing emails only for members who opt in.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Sales tax on orders
-- -----------------------------------------------------------------------------
drop function if exists public.mark_order_paid(uuid, text, text, text, jsonb, text);
create or replace function public.mark_order_paid(
  p_order uuid, p_session text, p_payment_intent text, p_charge text, p_ship_to jsonb, p_secret text,
  p_tax bigint default 0
) returns boolean language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
begin
  perform private.require_server_secret(p_secret);
  select * into o from public.orders where id = p_order for update;
  if o.id is null or o.stripe_checkout_session_id is distinct from p_session then
    return false;
  end if;
  if o.status <> 'pending_payment' then
    return true; -- already recorded
  end if;
  update public.orders
     set status = 'paid', paid_at = now(), stripe_payment_intent_id = p_payment_intent,
         stripe_charge_id = p_charge, ship_to = p_ship_to, payout_status = 'held',
         tax_cents = greatest(coalesce(p_tax, 0), 0)
   where id = o.id;
  update public.listings
     set quantity = greatest(quantity - o.quantity, 0),
         status = case when quantity - o.quantity <= 0 then 'sold' else status end
   where id = o.listing_id;
  return true;
end;
$$;
revoke all on function public.mark_order_paid(uuid, text, text, text, jsonb, text, bigint) from public;
grant execute on function public.mark_order_paid(uuid, text, text, text, jsonb, text, bigint) to anon, authenticated;

-- Held payouts now include the tax, so the server can leave it out of the
-- seller's share.
drop function if exists public.held_payouts(uuid, text);
create or replace function public.held_payouts(p_seller uuid, p_secret text)
returns table (order_id uuid, stripe_charge_id text, total_cents bigint, service_fee_cents bigint, boost_cents bigint,
               label_cost_cents bigint, tax_cents bigint)
language plpgsql security definer set search_path = public as $$
begin
  perform private.require_server_secret(p_secret);
  return query
    select o.id, o.stripe_charge_id, o.total_cents, o.service_fee_cents,
           greatest(o.platform_fee_cents - o.service_fee_cents, 0), o.label_cost_cents, o.tax_cents
      from public.orders o
     where o.seller_id = p_seller and o.payout_status = 'held' and o.stripe_charge_id is not null
       and o.status in ('paid', 'fulfilled', 'completed')
       and o.paid_at <= now() - interval '7 days'
       and not exists (select 1 from public.refund_requests r where r.order_id = o.id and r.status = 'open')
     order by o.paid_at;
end;
$$;
revoke all on function public.held_payouts(uuid, text) from public;
grant execute on function public.held_payouts(uuid, text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Homemade food: local only
-- -----------------------------------------------------------------------------
create or replace function public.homemade_food_no_shipping()
returns trigger language plpgsql as $$
begin
  if coalesce(new.attributes ->> 'homemade', '') = 'true' then
    new.ships := false;
    new.local_pickup := true;
  end if;
  return new;
end;
$$;

drop trigger if exists listings_homemade_no_shipping on public.listings;
create trigger listings_homemade_no_shipping before insert or update on public.listings
  for each row execute function public.homemade_food_no_shipping();

-- In-person hand-off is what keeps a homemade food sale local (and inside the
-- seller's state's cottage food law). The buyer also confirms it at checkout.

-- -----------------------------------------------------------------------------
-- Places under comprehensive U.S. sanctions (OFAC): Cuba, Iran, North Korea,
-- Syria. (Crimea, Donetsk and Luhansk are blocked by the website by IP
-- address; they don't have their own country codes.) Keep in step with
-- lib/sanctions.ts.
-- -----------------------------------------------------------------------------
create or replace function public.is_sanctioned_country(code text)
returns boolean language sql immutable as $$
  select upper(coalesce(code, '')) in ('CU', 'IR', 'KP', 'SY');
$$;

create or replace function public.block_sanctioned_places()
returns trigger language plpgsql as $$
begin
  if public.is_sanctioned_country(new.country_code) then
    raise exception 'sanctioned_country' using errcode = 'check_violation',
      hint = 'Anston is not available in this country.';
  end if;
  return new;
end;
$$;

drop trigger if exists listings_block_sanctioned on public.listings;
create trigger listings_block_sanctioned before insert or update of country_code on public.listings
  for each row execute function public.block_sanctioned_places();
drop trigger if exists profiles_block_sanctioned on public.profiles;
create trigger profiles_block_sanctioned before update of country_code on public.profiles
  for each row execute function public.block_sanctioned_places();

-- -----------------------------------------------------------------------------
-- Marketing emails: off unless the member opts in (at sign-up or on their
-- account page). Activity emails (messages, offers...) are separate and
-- already have their own switch.
-- -----------------------------------------------------------------------------
alter table public.profiles
  add column if not exists marketing_opt_in boolean not null default false,
  add column if not exists marketing_opt_in_at timestamptz;

create or replace function public.stamp_marketing_opt_in()
returns trigger language plpgsql as $$
begin
  if new.marketing_opt_in is distinct from old.marketing_opt_in then
    new.marketing_opt_in_at := case when new.marketing_opt_in then now() end;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_stamp_marketing on public.profiles;
create trigger profiles_stamp_marketing before update of marketing_opt_in on public.profiles
  for each row execute function public.stamp_marketing_opt_in();

-- Save the sign-up checkbox (sent as user metadata). Runs after the trigger
-- that creates the profile ("on_auth_user_created" sorts before this name).
create or replace function private.save_signup_marketing()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce((new.raw_user_meta_data ->> 'marketing_opt_in')::boolean, false) then
    update public.profiles set marketing_opt_in = true where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists zz_signup_marketing on auth.users;
create trigger zz_signup_marketing after insert on auth.users
  for each row execute function private.save_signup_marketing();

revoke all on all functions in schema private from public, anon, authenticated;
