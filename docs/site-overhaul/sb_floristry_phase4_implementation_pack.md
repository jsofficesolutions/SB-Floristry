SB Floristry — Phase 4: Technical Implementation & Rollout Pack

This handoff pack provides the exact copy-paste microcopy for shared Astro components (Header.astro, Footer.astro, Commission Terms), 301 redirect rules to protect SEO equity, and the scalable /locations/[town] template for your upcoming Essex local SEO rollout.

1. Shared Components Copy (Header.astro & Footer.astro)

A. Header (src/components/Header.astro)

Remove: Shop dropdown, Gift Picker, Subscriptions, shopping cart icon, and global Delivery Checker Modal.

Logo Alt Text: SB Floristry — Luxury Floral Design Studio, Essex & London

Primary Navigation Links:

Weddings & Events → /weddings-events

Bespoke Bouquets → /bespoke-bouquets

The Gothic Wing → /edits/gothic

Corporate (Dropdown):

Commercial Overview → /corporate

Hotels & Boutiques → /corporate/hotels-boutiques

Spas & Wellness → /corporate/spas-wellness

Events, PR & Stem Bars → /corporate/events

Funerals → /funerals

Our Story → /our-story

Primary Header CTA Button: Enquire → /contact

(Note: /trade/funeral-directors is intentionally omitted from the header to keep B2B trade logistics 100% separated from bereaved families.)

B. Footer (src/components/Footer.astro)

Remove: "Subscribe for 10% off your first luxury order", AI Advisor, Subscriptions, and Refund Policy.

Column 1 — The Studio:

Brand Description: Mother-and-daughter luxury floral design studio based in Romford, crafting bespoke bouquets, wedding installations, corporate florals, and dignified sympathy tributes across Essex and London.

NAP Details:

Private Studio: Romford, Essex (By Appointment)

Tel: 07712 707 849

Email: info@sbfloristry.co.uk

Hours: Mon–Fri 9am–5pm | Sat 9am–2pm

Column 2 — Private & Editorial:

Weddings & Events → /weddings-events

Custom Bespoke Bouquets → /bespoke-bouquets

The Gothic Wing → /edits/gothic

The Atelier Edits → /edits

Funerals & Sympathy → /funerals

Column 3 — Commercial & Trade:

Corporate & Hospitality → /corporate

Hotels & Boutiques → /corporate/hotels-boutiques

Spas & Wellness → /corporate/spas-wellness

Events, PR & Stem Bars → /corporate/events

(Thin divider rule)

Trade: Funeral Directors (RM & CM) → /trade/funeral-directors

Column 4 — Studio & Legal:

Our Story → /our-story

Enquire & Consultations → /contact

Privacy Policy → /privacy-policy

Terms & Commissions → /terms

Bottom Legal Bar:

© {year} SB Floristry. All rights reserved. Romford, Essex.

2. Commission Terms & Studio Policies (/terms Summary Copy)

Replaces the legacy e-commerce "Refund Policy" with clear, luxury commission-studio terms.

Heading: Terms & Commission Policies

1. Commission-Only Studio: Every bouquet, tribute, and event installation is ordered and crafted strictly to commission. Because fresh luxury blooms are procured directly from specialist growers for your specific date, no order is confirmed until we have approved availability and received payment or your booking deposit.

2. Notice Periods: We require 5 to 7 days’ notice for custom bespoke and gothic bouquets. For weddings, we recommend booking 6 to 12 months ahead; for private events, installations, and luxury stem bars, we ideally request at least one month’s notice. Funeral tributes are accommodated as quickly as possible—please call 07712 707 849 for urgent timelines.

3. Seasonal Stem Substitutions: Because we work with fresh, natural, luxury-grade blooms rather than fixed supermarket recipes, exact varieties depend on weekly grower availability. Where a specific stem is unavailable at peak quality, Sonja and Biljana reserve the right to substitute an equal or higher-grade seasonal bloom that honours your agreed colour palette and aesthetic.

4. Bespoke Bouquet Delivery & Collection: Hand-delivered bouquets cover a maximum 12-mile radius of our Romford studio. Studio collection is available by pre-arranged appointment only. If the recipient is unavailable at the agreed delivery window, we will leave the bouquet in a safe, sheltered spot or with a neighbour and notify you.

5. Cancellations & Amendments:

Bespoke & Gothic Bouquets: Cancellations or date changes require at least 72 hours’ notice prior to delivery so grower orders can be amended. Because stems are ordered specifically to commission, cancellations within 72 hours cannot be refunded.

Weddings & Large Events: Booking deposits are non-refundable and reserve your date exclusively in our studio calendar. Final balances are due 28 days prior to your event date.

3. Astro 301 Redirect Rules & Shopify-Lite Feature Flag

A. astro.config.mjs Redirects

Add these permanent redirects so legacy Shopify, subscription, and AI advisor links pass SEO equity cleanly instead of returning 404s:

// astro.config.mjs
export default defineConfig({
  redirects: {
    '/weddings': { status: 301, destination: '/weddings-events' },
    '/corporate/hotels': { status: 301, destination: '/corporate/hotels-boutiques' },
    '/corporate/funerals-overflow': { status: 301, destination: '/trade/funeral-directors' },
    '/collections/gothic': { status: 301, destination: '/edits/gothic' },
    '/collections/weddings': { status: 301, destination: '/weddings-events' },
    '/collections/sympathy': { status: 301, destination: '/funerals' },
    '/subscriptions': { status: 301, destination: '/bespoke-bouquets' },
    '/success': { status: 301, destination: '/bespoke-bouquets' },
    '/occasion-finder': { status: 301, destination: '/bespoke-bouquets' },
  }
});



(For wildcard legacy routes /collections/* and /products/*, configure a 301 rule in your host's vercel.json or Netlify _redirects pointing to /bespoke-bouquets—gated behind your ENABLE_PUBLIC_SHOP environment flag so you can re-enable full Shopify collections anytime in the future.)

B. Technical SEO Checklist (Pre-Launch)

robots Meta Tags:

/client-payment → noindex, nofollow

/privacy-policy, /terms → noindex, follow

/trade/funeral-directors → index, follow (indexed for B2B RM & CM search, hidden from consumer top nav)

JSON-LD Schema (LocalBusiness / Florist): Add on / and /contact with Romford, Essex areaServed (Brentwood, Chigwell, Chelmsford, Epping, Romford, Greater London), telephone 07712 707 849, and studio hours.

Google Business Profile (GBP) Action: Set up/verify SB Floristry as a Service-Area Business based in Romford (hiding residential/private studio street address while listing Essex & London service areas) and start requesting Google Reviews from past bespoke bouquet, funeral wreath, and Maylands Golf Club clients to replace the 3 homepage review placeholders.

4. Dynamic Local SEO Page Template (/locations/[town])

Use this Astro dynamic route template (src/pages/locations/[town].astro) to roll out high-converting local town pages without creating thin duplicate content.

A. Town Data Configuration (src/data/locations.ts Structure)

Crucially, include a withinBouquetRadius: boolean flag so towns within 12 miles of Romford highlight hand-delivered bespoke & gothic bouquets, while towns beyond 12 miles (such as Chelmsford or Central London) automatically emphasise Weddings, Staircase Installations, Corporate Accounts, and Funeral Tributes.

Town (slug)

withinBouquetRadius

Local Proof / Context Hooks to Inject

Brentwood (brentwood)

true

CM13–CM15, luxury residential bouquets, wedding estates, aesthetic clinics & hotels, funeral director liaison.

Chigwell (chigwell)

true

Luxury bespoke & gothic bouquets, aesthetic clinics & salons, private celebrations, Chigwell wedding venues.

Gidea Park (gidea-park)

true

Neighbouring our Romford studio (RM2), bespoke bouquets, private dinners, dignified funeral tributes.

Upminster & Hornchurch (upminster, hornchurch)

true

RM11–RM14, Maylands Golf Club nearby, bespoke bouquets, weddings, local funeral director liaison.

Loughton & Epping (loughton, epping)

true

Epping Forest weddings & marquees, luxury boutiques, bespoke bouquets, dignified sympathy flowers.

Chelmsford (chelmsford)

false (Events, Corporate & Funerals only)

CM1–CM3, Essex country estate weddings, staircase installations, hotel & corporate accounts, funeral tributes.

B. Dynamic SEO Metadata Formula

Meta Title (Target 50–60 chars): Luxury Florist in {Town} | Bespoke Floral Studio | SB Floristry

Meta Description (If withinBouquetRadius === true): Mother-and-daughter luxury florist serving {Town}. Bespoke & gothic bouquets from £120, 2027 weddings, corporate florals & dignified funeral tributes.

Meta Description (If withinBouquetRadius === false): Luxury floral design studio serving {Town}. Bespoke 2027 weddings, staircase installations, corporate floral contracts, and dignified funeral tributes.

C. Wireframe Copy Template (/locations/[town])

Section 1: Hero

Eyebrow: Serving {Town}, {CountyOrRegion} • Romford Design Studio

H1: Luxury Bespoke Florist Serving {Town}

Subheadline (Conditional):

If withinBouquetRadius === true: From our private Romford studio just minutes away, mother-and-daughter florists Sonja and Biljana craft custom bespoke bouquets, velvety gothic florals, 2027 wedding installations, corporate contracts, and dignified funeral tributes for clients across {Town}.

If withinBouquetRadius === false: From our private Essex design studio, mother-and-daughter florists Sonja and Biljana design luxury 2027 weddings, sweeping staircase installations, corporate floral contracts, and personal funeral tributes for venues and families across {Town}.

Primary CTA Button: Enquire for {Town} (links to /contact?location={slug})

Section 2: Local Services Grid (Conditional)

H2: Floral Design Services Available in {Town}

Card 1 (Show ONLY if withinBouquetRadius === true): Custom Bespoke & Gothic Bouquets in {Town} — Florist-designed hand-tied bouquets from £120 with zero cheap fillers, wrapped in matte black and gold and hand-delivered personally to {Town} addresses. Please allow 5–7 days’ notice. → Commission a Bouquet (/bespoke-bouquets) | The Gothic Wing (/edits/gothic)

Card 2: Weddings & Venue Installations in {Town} — Bridal bouquets, sweeping staircase installations, and reception tablescapes tailored to {Town} estates, golf clubs, and private venues. Now welcoming 2027 bookings. → Explore Weddings & Events (/weddings-events)

Card 3: Corporate, Hotel & Clinic Florals in {Town} — Weekly floral rotations (from £100/week) for {Town} hotels, boutiques, spas, aesthetic clinics, and luxury salons, plus one-off launch installations and stem bars. → Explore Corporate Styling (/corporate)

Card 4: Funerals & Sympathy Tributes in {Town} — Warm, unhurried guidance and nature-led luxury coffin sprays, wreaths, and sheaves, delivered directly to funeral directors and family homes in {Town}. → View Sympathy Tributes (/funerals)

Section 3: Local Delivery & Logistics Note ({localNote} — Unique Per Town)

H2: Personal Service From Our Romford Studio to {Town}

Body: {Unique 2–3 sentence local paragraph mentioning nearby postcodes, road links, local venue types, or Maylands Golf Club proximity so Google recognises each page as genuinely useful local content rather than a find-and-replace clone.}

Section 4: Closing CTA Band

H2: Planning a Commission or Event in {Town}?

Body: Share your date, venue or postcode, colour palette, and approximate budget. Biljana and Sonja review every enquiry personally and reply within 24 to 48 hours.

Primary CTA Button: Start Your Enquiry (links to /contact?location={slug})