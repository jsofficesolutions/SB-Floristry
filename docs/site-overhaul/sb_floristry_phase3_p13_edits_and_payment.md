SB Floristry — Phase 3: Page 13 Copy

Part A: The Atelier Edits Hub (/edits) & Part B: Private Client Payment Portal (/client-payment)

PART A: The Atelier Edits Hub (/edits)

1. SEO Metadata & Internal Linking

URL Slug: /edits

Indexing: index, follow

Meta Title (58 chars): The Atelier Edits | Signature Floral Styles | SB Floristry

Meta Description (147 chars): Explore The Atelier Edits from SB Floristry in Romford. Discover The Gothic Wing and future seasonal floral collections crafted for Essex & London.

Primary Keywords: SB Floristry Atelier Edits, signature luxury floral styles Essex London

Secondary Keywords: dark botanical florist UK, editorial floral design Essex London, bespoke floral aesthetics Romford, sculptural modern florist Essex

Internal Links (Outgoing):

/edits/gothic (Flagship live feature card — primary CTA)

/bespoke-bouquets (Commission route for classic & sculptural bespoke bouquets)

/weddings-events (Commission route for romantic weddings & seasonal staircase installations)

/contact (Closing custom brief CTA)

(Strict Separation Rule: Zero outgoing links to /trade/funeral-directors on this page.)

2. Wireframe Copy (Section by Section)

Section 1: Hero

Visual Direction: Clean editorial gallery header on warm alabaster with crisp charcoal typography and generous white space.

Eyebrow: Romford Design Studio • Curated Aesthetics

H1: The Atelier Edits

Subheadline: Distinct visual worlds created by Sonja and Biljana—exploring bold floral directions from dark botanicals to sculptural modern form, crafted strictly to commission.

Section 2: Flagship Live Edit — The Gothic Wing

(Full-Width Dark-Mode Editorial Spotlight Card: Deep charcoal/obsidian canvas, warm ivory text, brushed-gold border, high-contrast studio photograph of velvety black roses and black calla lilies in matte-black wrap)

Badge / Eyebrow: Flagship Edit • Now Open for Commissions

H2: The Gothic Wing

Subheading: Luxury Dark Botanical & Noir Floristry

Body: Led by co-founder Biljana, The Gothic Wing is dedicated to rich shadow, sculptural texture, and unapologetic drama. Built around velvety black roses, sleek black calla lilies, deep plum tones, and dark seasonal foliage—wrapped in matte black and sealed in gold. Available for bespoke bouquets from £120, dark-romantic 2027 weddings, and editorial installations.

Primary CTA Button (Gold Outline / Dark Fill): Step Inside The Gothic Wing (links to /edits/gothic)

Section 3: Studio Directions & Upcoming Edits

Eyebrow: Available to Commission Now • Dedicated Edits Coming Soon

H2: Further Studio Directions

Intro Copy: While The Gothic Wing is our first dedicated collection page, our studio works across a wide creative spectrum every week. Each direction below is available to commission now—and will expand into its own dedicated Edit as our seasonal archive grows.

(3-Column Clean Editorial Cards — sets up future /edits/[slug] expansion cleanly)

01. Heirloom Garden & Soft Romance

Status Tag: Led by Sonja • Available by Commission

Body: Abundant, overflowing silhouettes built with heavy-headed garden roses, seasonal peonies, hydrangeas, and trailing greenery. Soft blushes, warm ivories, and timeless romantic movement for weddings and classic bouquets.

Link: Explore Weddings & Bouquets → (links to /weddings-events)

02. Sculptural & Modern Minimalist

Status Tag: Studio Direction • Available by Commission

Body: Architectural stems, deliberate negative space, and striking single-variety studies—designed for contemporary homes, design-led venues, and clients who prefer clean gallery lines over traditional posies.

Link: Brief a Sculptural Bouquet → (links to /bespoke-bouquets)

03. Autumn & Winter Statement Installations

Status Tag: Seasonal Direction • Available by Commission

Body: Rich berries, deep foliage, twisted branches, and warm candlelit textures crafted for sweeping venue staircases, boutique entrances, and private seasonal gatherings across Essex and London.

Link: Discuss a Seasonal Installation → (links to /contact)

Section 4: Closing Consultation Band

Eyebrow: Bespoke by Nature

H2: Have a Mood All Your Own?

Body: You never have to fit into a fixed style. Share your colour palette, a few saved inspiration images, and your budget—and we will design something built strictly around your brief.

Primary CTA Button: Start an Enquiry (links to /contact)

3. Conversion Rationale (/edits)

Future-Proofs the Brand Architecture: Launching /edits with The Gothic Wing as the flagship live feature gives SB Floristry a clean home for future trend-led collections (/edits/english-garden, /edits/sculptural-modern, /edits/autumn-winter) without ever cluttering the top navigation.

Turns Every Aesthetic Into an Active Lead Path: Even before future sub-pages are built, each "Studio Direction" card routes high-intent visitors straight into /weddings-events, /bespoke-bouquets, or /contact so zero browsing traffic hits a dead end.

PART B: Private Client Payment Portal (/client-payment)

Technical & Shopify Architecture Note (For Developer):

Set <meta name="robots" content="noindex, nofollow"> on this route so it never appears in Google search results.

Keep the lightweight Shopify Storefront API / Checkout integration active strictly on this page, while keeping public /collections/* and /products/* gated behind an environment flag (e.g., ENABLE_PUBLIC_SHOP=false) so the full catalogue can be reactivated later with zero rebuild.

Omit the standard site header navigation on this page (display the centred SB Floristry logo only) to keep the payment experience focused and distraction-free.

1. Utility Page Metadata

URL Slug: /client-payment

Indexing: noindex, nofollow (Direct private link shared by Biljana & Sonja upon confirming a commission)

Page Title (44 chars): Private Client Payment Portal | SB Floristry

Meta Description (113 chars): Secure private payment portal for confirmed SB Floristry bespoke bouquets, wedding deposits, and event commissions.

2. Wireframe Copy (Section by Section)

Section 1: Minimal Studio Header

Layout: Centred SB Floristry logo on a crisp matte-charcoal strip with a fine brushed-gold underline. No main navigation menu or promotional banners.

Right Utility Link: Need assistance? 07712 707 849 (clickable tel: link)

Section 2: Portal Welcome

Eyebrow: Private Client Checkout • By Invitation

H1: Confirm Your Floral Commission

Subheadline: Thank you for commissioning SB Floristry. Once Sonja and Biljana have confirmed your date and quote, select your agreed commission or deposit below to complete payment securely.

(Subtle Reassurance Box — prevents accidental unconfirmed payments)

Note: Not yet spoken with our studio? Because every piece is crafted strictly to order, please submit an enquiry first so we can confirm availability for your date. Submit an Enquiry → (links to /contact)

Section 3: Select Your Confirmed Commission (Shopify-Lite Module)

(Clean, matte-charcoal and warm alabaster interactive selector connected directly to lightweight Shopify checkout)

Step 1: Choose Your Payment Type (3 Clean Tab or Card Selectors)

Option A: Bespoke & Gothic Bouquets

The Signature Commission — £120

The Statement Commission — £180

The Grand Commission — £250

Option B: Wedding & Event Booking Deposit

Event / Installation Date Deposit — £250

Full-Service Wedding Date Deposit — £500

Option C: Custom Quoted Amount / Remaining Balance

Pay Agreed Studio Quote (Dynamic Shopify draft-order checkout link or £10/£50 unit selector as configured in Shopify)

Step 2: Add Your Commission Reference (Required order-note fields passed into Shopify checkout)

Field 1: Client Full Name * (Placeholder: Same name used on your enquiry)

Field 2: Confirmed Delivery, Event, or Service Date *

Field 3: Brief Reference or Postcode * (Placeholder: e.g. Gothic Bouquet — RM2, or Maylands Golf Club Deposit)

Primary CTA Button (Gold Fill / Dark Text): Proceed to Secure Checkout

Accepted Payment Methods Line: Powered by Shopify Secure Checkout • Apple Pay • Shop Pay • Visa • Mastercard • Amex

Section 4: What Happens Next (Post-Payment Clarity)

(3-Column Calm Reassurance Strip)

01. Instant Payment Receipt
You will receive an automatic confirmation receipt by email the moment your payment completes.

02. Date & Stems Locked In
Your delivery slot or event date is reserved in our Romford studio calendar, and Biljana and Sonja will confirm receipt personally within 24 hours.

03. Personal Delivery or Styling
Bespoke bouquets are hand-delivered in our matte-black and gold studio presentation; weddings, events, and tributes proceed exactly to your agreed schedule.

Section 5: Minimal Footer

Direct Support Line: Questions about your quote or payment? Call Sonja and Biljana on 07712 707 849 or email info@sbfloristry.co.uk.

Legal Links: Commission Terms & Cancellation Policy (/terms)  |  Privacy Policy (/privacy-policy)

Copyright: © 2026 SB Floristry. Romford, Essex.

3. Conversion Rationale (/client-payment)

Maintains Luxury Perception Right Through Checkout: Rather than sending clients to a generic, cluttered Shopify storefront with unrelated product thumbnails, a dedicated matte-black-and-gold private portal feels like a bespoke Mayfair atelier while still giving clients one-tap Apple Pay and Shop Pay convenience.

Prevents Unscheduled Orders & Admin Friction: Including a polite pre-payment check ("Not yet spoken with our studio?") and requiring the Client Name, Confirmed Date, and Brief Reference before checkout ensures Biljana never receives an anonymous payment she has to chase down by email.

Preserves Future E-Commerce Optionality: Keeping Shopify active strictly behind /client-payment achieves your exact technical goal—zero public e-commerce clutter today, with the ability to switch full collections back on later whenever the business is ready.