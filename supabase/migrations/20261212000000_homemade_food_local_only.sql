-- =============================================================================
-- Homemade food is pickup or local delivery only.
--
-- Cottage food laws are state laws: homemade food can't cross state lines
-- (that needs an FDA-regulated commercial kitchen), and most states don't
-- allow it to be mailed at all. So a food listing marked "Made in a home
-- kitchen" (attributes.homemade) never ships. Food from a licensed kitchen
-- carries its permit number (attributes.food_permit, checked by the website)
-- and can ship as before.
-- =============================================================================

create or replace function private.homemade_food_no_shipping()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce((new.attributes ->> 'homemade')::boolean, false) then
    new.ships := false;
    new.shipping_cents := 0;
    new.local_pickup := true;
  end if;
  return new;
end;
$$;
revoke all on function private.homemade_food_no_shipping() from public, anon, authenticated;

drop trigger if exists listings_homemade_no_shipping on public.listings;
create trigger listings_homemade_no_shipping
  before insert or update of attributes, ships, shipping_cents, local_pickup on public.listings
  for each row execute function private.homemade_food_no_shipping();

-- Homemade food listed before this change stops shipping.
update public.listings
   set ships = false, shipping_cents = 0, local_pickup = true
 where ships and coalesce((attributes ->> 'homemade')::boolean, false);
