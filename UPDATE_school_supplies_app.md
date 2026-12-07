# ZARODA SCHOOL — Supplies: school suppliers inside the School app

Schools ordering from suppliers on ZARODA (the supplier's /schools/<link> pages on the Marketplace) no longer need
a separate app: their suppliers live under **Supplies** in the ZARODA SCHOOL app.

## Changes
- **/apps**: new **ZARODA Supplies** card (between KSEF and Books); share text, page description and the installed
  app's description mention Supplies; long-press shortcut "Supplies" on the app icon.
- **/apps/supplies** (new): the school's suppliers on this phone, each with "Order and see invoices" (opens the
  supplier's ordering page, where the school signs in with its phone and PIN). Add a supplier by tapping
  "Add to ZARODA SCHOOL app" on the supplier's page, or by pasting the supplier's link. Remove from this phone.
- The list is kept on the device (localStorage). Nothing is stored on the server; no backend change.

## After deploying
- Optional env on the frontend: `NEXT_PUBLIC_MARKETPLACE_URL` (default https://shop.zarodashop.com).
- Ships with the POS change on branch claude/zaroda-marketplace-app-strategy-m02j43 (the "Add to ZARODA SCHOOL app" card).
