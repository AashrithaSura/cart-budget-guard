# Cart Budget Guard

An optional spending-awareness feature inside a small React storefront (**Aangan**). A shopper sets a rupee budget, and the cart shows live totals with one of four calm states — Normal, Approaching, Reached, Exceeded — plus helpful actions. Checkout is never blocked, the budget never changes on its own, and copy never pressures.

This repository contains both the runnable application and the six assignment deliverables.

## Screenshots

| Storefront | Approaching budget (₹800 of ₹1,000 = 80%) |
| --- | --- |
| ![Aangan storefront with hero and budget card](screenshots/shop.png) | ![Cart showing approaching budget at 80%](screenshots/cart-approaching.png) |

| Exceeded budget (₹1,240, over by ₹240) | Checkout stays open over budget |
| --- | --- |
| ![Cart showing budget exceeded by ₹240](screenshots/cart-exceeded.png) | ![Checkout preview dialog with over-budget notice](screenshots/checkout-over-budget.png) |

<p><img src="screenshots/mobile-cart.png" width="300" alt="Cart at 390 px mobile viewport showing budget exceeded" /><br /><em>Mobile, 390 px: the same budget card and exceeded state in a single column.</em></p>

## Run the app

Requires Node.js (verified on Node 24.22.1).

```bash
npm install
npm run dev     # open the printed URL (default http://localhost:5173)
npm test        # 3 files, 82/82 tests
npm run build   # production bundle into dist/
```

Routes: `#/shop` and `#/cart`. Set a budget of **₹1,000** on the cart page to try the states:

| State | Cart | Total | % used |
| --- | --- | --- | --- |
| Normal | 2 × Terra Insulated Bottle (₹399) | ₹798 | 79.8% |
| Approaching | 1 × Brew Pour-Over Set (₹800) | ₹800 | 80.0% |
| Reached | 1 × Halo Desk Lamp (₹1,000) | ₹1,000 | 100% |
| Exceeded | Brew Pour-Over + Botanica Hand Cream Trio (₹440) | ₹1,240 | 124% |
| Coupon crosses state | Terra Bottle + Botanica Trio (₹839), apply `KORA10` | ₹755 | 75.5% |

Pricing: GST-inclusive prices (18% disclosed only); `KORA10` = 10% off items capped at ₹150, applied before the ₹499 free-delivery test, otherwise ₹49 delivery. Budget is optional, whole rupees ₹100–₹10,00,000, stored in LocalStorage under `aangan-budget-guard-v1` with validation and safe fallback.

## Repository layout

```
├── src/                  Application source (14 components, hooks, reducer, pure pricing module, tests)
├── public/               Local WebP imagery and favicon
├── screenshots/          App screenshots used in this README
├── index.html            Vite entry HTML
├── package.json          Scripts and dependencies
├── vite.config.js
├── 01_PR_FAQ.pdf         Deliverable 01 — launch PR/FAQ (1 page)
├── 02_Mob_Elaboration_with_AI.pdf  Deliverable 02 — brief, AI draft, review edits (2 pages)
├── 03_Design_Document.pdf          Deliverable 03 — options, architecture, risks (3 pages)
├── 04_One_Bolt/
│   ├── Bolt_Log.pdf      Deliverable 04 — Plan–Execute log (4 pages)
│   └── Source_Code/      Clean snapshot of the app source (no node_modules, no dist)
├── 05_Mock_COE.pdf       Deliverable 05 — hypothetical incident review (1 page)
└── 06_Reflection.pdf     Deliverable 06 — reflection (1 page)
```

## Deliverables

| # | File | What it covers |
| --- | --- | --- |
| 01 | [01_PR_FAQ.pdf](01_PR_FAQ.pdf) | Why a shopper needs the feature, launch press release, customer and internal FAQs |
| 02 | [02_Mob_Elaboration_with_AI.pdf](02_Mob_Elaboration_with_AI.pdf) | Original brief, AI's first proposal, seven review edits with reasons, stories, acceptance criteria, NFRs, risks, units |
| 03 | [03_Design_Document.pdf](03_Design_Document.pdf) | LocalStorage vs backend trade-offs, chosen architecture, diagram, failure handling, open questions |
| 04 | [04_One_Bolt/Bolt_Log.pdf](04_One_Bolt/Bolt_Log.pdf) | U1–U8: AI plan → my review → AI execute → my validation, with real evidence |
| 04 | [04_One_Bolt/Source_Code/](04_One_Bolt/Source_Code) | Clean source snapshot of the app (source, public assets, config) |
| 05 | [05_Mock_COE.pdf](05_Mock_COE.pdf) | Hypothetical stale-warning incident: impact, timeline, 5 Whys, owner-dated actions, blameless review |
| 06 | [06_Reflection.pdf](06_Reflection.pdf) | Where AI helped or erred, rejected suggestions, own decisions, lessons |

The customer quote in the PR/FAQ and the incident in the Mock COE are labelled illustrative/hypothetical. Application and test code was written by AI under human review; the Bolt Log records which fixes changed product code versus a test fixture or verification script.

## Verification (final run)

- **Tests:** 82/82 passed — 56 logic (`src/lib/budget.test.js`), 10 state (`src/state/shopReducer.test.js`), 16 UI (`src/App.test.jsx`), 10.47 s.
- **Build:** 2.09 s — JS 269.23 kB (gzip 83.10 kB), CSS 52.88 kB (gzip 10.23 kB).
- **Browser checks:** Playwright + Chromium at 1440×900, 1920×1080, 390×844 and 360×780 — states, exact copy, persistence, focus trap/Escape/restore, exceeded checkout, no horizontal overflow, zero console errors or warnings.

## Notes

- **AI assistance:** application and test code was written by AI under review; the brief, review decisions and validation were human. Details are recorded in the Mob Elaboration, Bolt Log and Reflection.
- **Hypothetical content:** the customer quote in the PR/FAQ and the incident in the Mock COE are illustrative/simulated and labelled as such.
- No accounts, backend, network requests, secrets or personal data are involved.
