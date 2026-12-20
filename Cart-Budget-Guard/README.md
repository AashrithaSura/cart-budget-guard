# Cart Budget Guard — Assignment Submission

**Aangan · Cart Budget Guard** is an optional spending-awareness feature inside a small e-commerce cart. A shopper can set a rupee budget, and the cart shows live totals and one of four calm states — Normal, Approaching, Reached, Exceeded — with helpful actions. It never blocks checkout, never changes the budget on its own, and never pressures the shopper.

This folder contains the complete assignment lifecycle: six deliverables plus the runnable source code.

---

## Screenshots

Screenshots are stored in the repository's top-level `screenshots/` folder.

| Storefront | Approaching budget (₹800 of ₹1,000 = 80%) |
| --- | --- |
| ![Aangan storefront with hero and budget card](../screenshots/shop.png) | ![Cart showing approaching budget at 80%](../screenshots/cart-approaching.png) |

| Exceeded budget (₹1,240, over by ₹240) | Checkout stays open over budget |
| --- | --- |
| ![Cart showing budget exceeded by ₹240](../screenshots/cart-exceeded.png) | ![Checkout preview dialog with over-budget notice](../screenshots/checkout-over-budget.png) |

<p><img src="../screenshots/mobile-cart.png" width="300" alt="Cart at 390 px mobile viewport showing budget exceeded" /><br /><em>Mobile, 390 px: the same budget card and exceeded state in a single column.</em></p>

---

## Folder contents

```
Cart-Budget-Guard/
├── 01_PR_FAQ.pdf                     1 page   Launched-product press release + customer and internal FAQs
├── 02_Mob_Elaboration_with_AI.pdf    2 pages  Original brief, AI's first proposal, review edits, stories, ACs, NFRs, risks, units
├── 03_Design_Document.pdf            3 pages  Problem, requirements, Option A vs Option B, chosen architecture, diagram, risks
├── 04_One_Bolt/
│   ├── Bolt_Log.pdf                  4 pages  Plan–Execute log for units U1–U8 with review decisions and validation evidence
│   └── Source_Code/                          Clean snapshot of the runnable application (no node_modules, no dist)
├── 05_Mock_COE.pdf                   1 page   Hypothetical production incident: stale approaching alert after a coupon
├── 06_Reflection.pdf                 1 page   What AI helped with, got wrong, what I rejected and decided (~½ page of content)
└── README.md                                 This file
```

### `04_One_Bolt/Source_Code/`

```
Source_Code/
├── public/            Local WebP imagery (hero + 8 products), favicon.svg
├── src/
│   ├── components/    14 UI components (shop, cart, dialogs, budget card/alert, toasts, header, footer…)
│   ├── data/          products.js — 8 products, prices, stock, categories
│   ├── hooks/         useShopState, useHashRoute, useModalFocus, useToast
│   ├── lib/           budget.js — pure budget, pricing and copy logic; budget.test.js (56 tests)
│   ├── state/         shopReducer.js — reducer, validation, LocalStorage envelope; shopReducer.test.js (10 tests)
│   ├── test/          Vitest/RTL setup
│   ├── App.jsx        App composition, dialogs, routing; App.test.jsx (16 tests)
│   ├── main.jsx       Entry point
│   └── styles.css     Design tokens, responsive layout, motion and focus styles
├── index.html
├── package.json
├── package-lock.json
└── vite.config.js
```

The working copy lives at `C:\Users\suraa\Desktop\CART`; the snapshot above is a byte-for-byte copy of its source and config.

---

## How to install and run

Requires Node.js (verified on Node 24.22.1). From the submission folder:

```bash
cd 04_One_Bolt/Source_Code
npm install
npm run dev
```

Or run the working copy directly:

```bash
cd C:\Users\suraa\Desktop\CART
npm install
npm run dev
```

Vite prints a local URL (default `http://localhost:5173`). The app has two hash routes: `#/shop` and `#/cart`. Everything is client-side; there is no backend, account, network request or personal data.

### Other commands

| Command | Purpose | Last verified result |
| --- | --- | --- |
| `npm test` | Run the automated suite (Vitest) | 3 files, **82/82 tests passed** in 10.47 s — budget 56, state 10, UI 16 |
| `npm run build` | Production build into `dist/` | Built in **2.09 s** — JS 269.23 kB (gzip 83.10 kB), CSS 52.88 kB (gzip 10.23 kB) |
| `npm run preview` | Serve the production build locally | For a quick local check of `dist/` |

Browser verification (Playwright-core + Chromium) was run at 1440×900, 1920×1080, 390×844 and 360×780 before the project moved to `Desktop\CART`: all states and exact copy, live recalculation, persistence after reload, focus trap/Escape/restore, exceeded checkout, no horizontal overflow, and zero console errors or warnings. Tests and build were re-run after the move; browser checks were not repeated in the moved folder.

---

## Demo states

Set a budget of **₹1,000** on the cart page, then add items. All arithmetic is GST-inclusive; prices are from the real 8-product catalog.

| State | Cart | Total | % used | Notes |
| --- | --- | --- | --- | --- |
| **Normal** | 2 × Terra Insulated Bottle (₹399) | ₹798 | 79.8% | Below 80%; free delivery (≥ ₹499) |
| **Approaching** | 1 × Brew Pour-Over Set (₹800) | ₹800 | 80.0% | At 80%, under the limit |
| **Reached** | 1 × Halo Desk Lamp (₹1,000) | ₹1,000 | 100% | Dedicated “reached” copy; checkout still open |
| **Exceeded** | Brew Pour-Over (₹800) + Botanica Hand Cream Trio (₹440) | ₹1,240 | 124% | Over by ₹240; Review Cart and Update Budget |
| **Exceeded → relax** | Same cart, apply coupon `KORA10` | ₹1,116 | 111.6% | 10% off capped at ₹150 = −₹124; over by ₹116 |
| **Coupon crosses state** | Terra Bottle + Botanica Trio (₹839), apply `KORA10` | ₹755 | 75.5% | ₹839 (83.9%, approaching) → −₹84 → ₹755 (75.5%, normal) |

Pricing rules: prices include 18% GST (disclosed, never added on top); `KORA10` gives 10% off items up to ₹150 **before** the ₹499 free-delivery test, otherwise delivery is ₹49; budgets accept whole rupees from ₹100 to ₹10,00,000. State is persisted in LocalStorage under `aangan-budget-guard-v1` as a versioned envelope, with validation and safe fallback for corrupt or legacy data.

---

## Document index and what each answers

| # | File | Main question it answers |
| --- | --- | --- |
| 01 | `01_PR_FAQ.pdf` | Why does a shopper need this, what does it do, and what would we say at launch? |
| 02 | `02_Mob_Elaboration_with_AI.pdf` | Did I actually review and improve AI's first draft? (Seven recorded edits, with reasons) |
| 03 | `03_Design_Document.pdf` | LocalStorage vs backend — what did I compare, choose, and why? |
| 04 | `04_One_Bolt/Bolt_Log.pdf` | How was it really built? Eight units, each with AI plan → my review → AI execution → my validation |
| 05 | `05_Mock_COE.pdf` | If a coupon left a stale warning in production, how would we respond and prevent it? |
| 06 | `06_Reflection.pdf` | Where AI helped or erred, what I rejected, which decisions were mine, and what I learned |

All six documents share one story and one set of numbers: the same eight-product catalog, the same pricing order, and the same verification evidence (82 tests, 2.09 s build, browser checks at 360–1920 px).

---

## Honesty and hypotheticals (please read)

- **AI assistance.** AI wrote the application and test code under my direction. I set the brief and non-negotiables, reviewed plans, made the adjustments recorded in the deliverables, and validated every unit before accepting it. No application or test file was hand-edited by me. No passwords, API keys or personal data were placed in any prompt — the app has no accounts, backend or external services.
- **Hypothetical content.** The customer quote in `01_PR_FAQ.pdf` is illustrative and labelled as written for the launch release; it is not a real customer. `05_Mock_COE.pdf` is a simulated incident: all dates, times, counts, severities, owners and metrics are invented for the exercise and labelled hypothetical; only the cart arithmetic matches the shipped app.
- **Verification.** Test, build and bundle figures quoted across the documents come from the final run in `C:\Users\suraa\Desktop\CART`. The bolt log states which fixes changed product code (removing an unused hero preload in `index.html`) versus a test fixture or the browser script.
- **Not done yet.** No manual screen-reader or real-device audit was performed; accessibility was checked through semantics, keyboard automation and reduced-motion CSS. Browser checks were run before the folder move and not re-run afterwards.
