-- =============================================================================
-- Cars, homes and businesses for sale.
--
-- * New category: Businesses for sale ("Sell your business").
-- * Vehicles, Homes and Businesses for sale are "contact the seller" when sold:
--   no checkout, no offers to pay through Anston (the deal closes at the
--   county tax office, a title company or a business attorney). Rentals of
--   cars and homes still use the booking calendar. Auctions are turned off
--   for these categories.
-- * They can't be shipped (nor can services).
-- Category-specific details (mileage, VIN, bedrooms, revenue...) live in
-- listings.attributes; the website checks them.
-- =============================================================================

alter table public.categories add column if not exists contact_only boolean not null default false;
alter table public.categories add column if not exists can_ship boolean not null default true;

insert into public.categories (slug, name_en, name_ar, name_es, name_zh, name_fr, name_ur, names, icon, allowed_modes, requires_license, sort_order)
values (
  'businesses-for-sale', 'Businesses for sale', 'أعمال تجارية للبيع', 'Negocios en venta', '出售企业', 'Entreprises à vendre', 'فروخت کے لیے کاروبار',
  '{"hi": "बिक्री के लिए व्यवसाय", "bn": "বিক্রয়ের জন্য ব্যবসা", "id": "Bisnis dijual", "pt": "Negócios à venda", "ru": "Продажа бизнеса", "de": "Unternehmen zu verkaufen", "it": "Attività in vendita", "tr": "Satılık işletmeler", "ja": "事業売却", "ko": "사업체 매매", "vi": "Sang nhượng kinh doanh", "fil": "Negosyong ibinebenta", "fa": "کسب‌وکار برای فروش", "sw": "Biashara zinazouzwa", "he": "עסקים למכירה"}'::jsonb,
  '🤝', '{sale}', false, 105
)
on conflict (slug) do update set is_active = true, allowed_modes = excluded.allowed_modes, names = excluded.names, icon = excluded.icon;

update public.categories
   set contact_only = true, can_ship = false
 where slug in ('vehicles', 'real-estate', 'businesses-for-sale');

-- No auctions for cars and homes (an auction ends in a checkout).
update public.categories set allowed_modes = '{sale,rental}' where slug in ('vehicles', 'real-estate');
delete from public.listing_modes m
 using public.listings l, public.categories c
 where m.listing_id = l.id and l.category_id = c.id
   and c.slug in ('vehicles', 'real-estate') and m.mode = 'auction'
   and not exists (select 1 from public.bids b where b.listing_id = l.id);

-- Services can't ship either.
update public.categories set can_ship = false
 where slug = 'services' or parent_id = (select id from public.categories where slug = 'services');

-- The category's rule, or its parent's (Tutoring follows Services).
create or replace function private.category_rule(p_category integer, p_rule text)
returns boolean language sql stable security definer set search_path = public as $$
  select case p_rule
           when 'contact_only' then c.contact_only or coalesce(p.contact_only, false)
           when 'no_shipping' then not c.can_ship or not coalesce(p.can_ship, true)
         end
    from public.categories c
    left join public.categories p on p.id = c.parent_id
   where c.id = p_category;
$$;
revoke all on function private.category_rule(integer, text) from public, anon, authenticated;

-- Listings that can't ship never say they ship.
create or replace function private.listings_no_shipping()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if private.category_rule(new.category_id, 'no_shipping') then
    new.ships := false;
    new.shipping_cents := 0;
  end if;
  if private.category_rule(new.category_id, 'contact_only') then
    new.boost_bps := 0;  -- a boost is paid out of a sale on Anston
  end if;
  return new;
end;
$$;
revoke all on function private.listings_no_shipping() from public, anon, authenticated;
drop trigger if exists listings_no_shipping on public.listings;
create trigger listings_no_shipping before insert or update of category_id, ships, shipping_cents, boost_bps on public.listings
  for each row execute function private.listings_no_shipping();

update public.listings l set ships = false, shipping_cents = 0
  where l.ships and private.category_rule(l.category_id, 'no_shipping');
update public.listings l set boost_bps = 0
  where l.boost_bps > 0 and private.category_rule(l.category_id, 'contact_only');

-- Contact-only listings can't be bought, or offered on, through Anston.
create or replace function private.block_contact_only_sale()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  cat integer;
begin
  -- Orders for rentals and bookings are fine (only sales go through the seller).
  if tg_table_name = 'orders' then
    if to_jsonb(new) ->> 'mode' <> 'sale' then
      return new;
    end if;
  end if;
  select category_id into cat from public.listings where id = new.listing_id;
  if cat is not null and private.category_rule(cat, 'contact_only') then
    raise exception 'contact_seller' using errcode = 'check_violation',
      hint = 'Message the seller: cars, homes and businesses are sold directly, not through checkout.';
  end if;
  return new;
end;
$$;
revoke all on function private.block_contact_only_sale() from public, anon, authenticated;

drop trigger if exists orders_contact_only on public.orders;
create trigger orders_contact_only before insert on public.orders
  for each row execute function private.block_contact_only_sale();
drop trigger if exists offers_contact_only on public.offers;
create trigger offers_contact_only before insert on public.offers
  for each row execute function private.block_contact_only_sale();

update public.listing_modes m set accepts_offers = false
  from public.listings l
 where m.listing_id = l.id and m.mode = 'sale' and m.accepts_offers
   and private.category_rule(l.category_id, 'contact_only');
