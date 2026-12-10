# Anston database

The schema lives in [`supabase/migrations/`](../supabase/migrations/). Run the files in order: `20261111000000_initial_schema.sql`, then `20261111020000_more_languages.sql`.

## How the tables connect

```mermaid
erDiagram
    profiles ||--o{ listings : sells
    categories ||--o{ categories : "has subcategories"
    categories ||--o{ listings : groups
    listings ||--o{ listing_modes : "offered as"
    listings ||--o{ listing_images : has
    listings ||--o{ bids : receives
    listings ||--o{ offers : receives
    listings ||--o{ reservations : "booked by"
    listings ||--o{ orders : "sold in"
    listings ||--o{ conversations : "discussed in"
    listings ||--o{ favorites : "saved in"
    listings ||--o{ reports : "reported in"
    profiles ||--o{ bids : places
    profiles ||--o{ offers : makes
    profiles ||--o{ reservations : books
    profiles ||--o{ orders : "buys / sells"
    orders ||--o{ reviews : "reviewed in"
    conversations ||--o{ messages : contains
    profiles ||--o{ messages : sends
```

## Tables

| Table | What it stores |
| --- | --- |
| `profiles` | One row per user (created automatically at sign-up). Buyers and sellers are the same user. Holds preferred language (English, Arabic, Spanish, Chinese, French or Urdu), location, Stripe Connect account, and rating. |
| `categories` | Category tree with names in English, Arabic, Spanish, Chinese, French and Urdu, which ways to trade each allows (`allowed_modes`), whether a license is required, and the extra fields each category expects (`attribute_schema`). |
| `listings` | The item, property or service: title, description, condition, currency, location, status, and category-specific details in `attributes` (JSON). Includes full-text search. |
| `listing_modes` | How a listing is offered: `sale` (fixed price, optional offers), `auction` (start/reserve/buy-now price, end time), `rental` (rate per hour/day/week/month, deposit), `booking` (price per session). A listing can have several. |
| `listing_images` | Photo paths in Supabase Storage, in display order. |
| `bids` | Auction bids. The database rejects bids from the seller, bids below the start price or minimum increment, and bids on closed auctions. |
| `offers` | "Make an offer" on fixed-price listings, visible only to buyer and seller. |
| `reservations` | Rentals and service bookings as time ranges. The database refuses overlapping reservations for the same listing. |
| `orders` | Every completed deal of any kind, with amounts, Anston's fee and Stripe IDs. Only the server creates orders (after Stripe confirms payment). |
| `conversations`, `messages` | Buyer–seller chat, private to the two people. |
| `reviews` | One review per side per order, only after the order is fulfilled. Updates the user's rating automatically. |
| `favorites` | Listings a user saved. |
| `reports` | The "Report" button. Only admins can read and resolve reports. |
| `ip_claims` | Copyright and trademark takedown notices from `/report-ip` (no account needed; filed through `submit_ip_claim`). Only admins read and resolve them, on `/admin/ip`. |
| `ip_strikes` | One strike per listing removed for counterfeits or IP. Added only through `add_ip_strike`, which emails the seller and suspends them at 3 strikes in 12 months. |

## Rules worth knowing

- **Money** is stored in minor units (cents) plus a 3-letter currency code (`USD`, `SAR`, `EUR`), so prices never have rounding errors.
- **Row Level Security** is on for every table: people can only see and change what they should (for example, a user can't edit someone else's listing or make themselves an admin).
- **Category rules** are enforced: a vehicle can't be listed as a service booking, because `vehicles` doesn't allow `booking`.
- **Homemade food** listings use `attributes.homemade = true` plus the cottage food label fields (`producer_name`, `producer_id_or_address`, `allergens`, `made_on`). The app must show these before checkout, per the Prohibited Items Policy.

- **Counterfeit checks** (`lib/counterfeit.ts`): words like "replica" or "1:1" block a listing; brands that are often faked set `listings.brand_flags` and need the seller's authenticity confirmation; luxury brands under $100 are saved as `suspended` until an admin approves them on `/admin/brands`.
- **INFORM Consumers Act**: `inform_sellers()` lists sellers by paid sales in the last 12 months for `/admin/inform`; admins record verification in `profiles.inform_verified_at`.

- **Sales tax**: when `STRIPE_TAX=on`, checkout uses Stripe Tax; the tax is saved in `orders.tax_cents` and left out of the seller's payout (Anston pays it to the state).
- **Homemade food** (`attributes.homemade = true`) can't ship: a trigger forces `ships = false`, and buyers confirm in-person pickup or delivery at checkout.
- **Sanctioned places** (Cuba, Iran, North Korea, Syria) can't be used as a listing or profile country (`is_sanctioned_country`), and the website blocks those countries plus Crimea, Donetsk and Luhansk by IP (`proxy.ts`, `lib/sanctions.ts`).
- **Marketing emails**: `profiles.marketing_opt_in` (off by default, with the time it was turned on).

## Running it

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the migration file, and run it. Or, with the Supabase CLI: `supabase link` then `supabase db push`.
3. Create a Storage bucket named `listing-images` for photos.
