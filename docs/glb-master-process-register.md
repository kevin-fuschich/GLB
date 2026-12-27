# GLB Master Process Register

Baseline: 2026-12-25. Companion: fieldstock-master-checklist-checkpoint-2026-12-25.md.

| Process | Status | Next verification |
|---|---|---|
| Card inventory | Partial verification | Reconcile non-player editions, actual issuance and serial uniqueness |
| Pack distribution | Pending | Inspect allocation, eligibility, atomic depletion and replay prevention |
| Collector ownership | Pending | Verify persistence, authorization and uniqueness |
| Claim and Create | Pending regression | Test submission, approval and rewards |
| Birthday packs | Pending | Test eligibility and unique inserts |
| Welcome packs | Pending | Test first-time eligibility and duplicate prevention |
| Fantasy contests | Pending | Test scoring and rewards |
| Website integrity | Pending | Audit links, assets and mobile behavior |
| Private artwork | Pending | Verify secure persistence and authorized retrieval |

## Audit 001 — Edition quantities
Read-only live Supabase query joining glb_checklist_cards and glb_checklist_variants. All 264 records in each player edition match target: Base 500, Refractor 100, Gold 25, Black 1. Total theoretical player print run 165264. Not verified physical issuance or circulation. Non-player Base: 112 records at 1000, 19 at 500; 19 Other subjects also have Refractor 100, Gold 25, Black 1. Reconcile special collection rules before changing quantities. RLS enabled on glb_checklist_cards, glb_claim_receipts, glb_claims and glb_packs; policy effectiveness not tested. No database mutations. Next: inspect inventory and pack schemas, constraints and allocation functions; verify existing issuance before corrections. Do not consume live inventory for tests or reset ownership. Maintain public documentation without credentials, user data or exploitable security details.

## Audit 002 — Pack allocation and inventory
2026-12-25. Read-only inspection of live pack-opening function and inventory constraints. Owner/session and release checks, set-level locking, insufficient-stock rejection, repeat-open protection and ownership history are present. Unique edition/serial, copy allocation and reward-key constraints are present. Inventory: Base 312 editions / 156000 copies; Black 312 / 312; Gold 312 / 7220; Refractor 283 / 28300. Total 191832 copies, zero currently owned in this set. No edition quantity mismatches or serial overruns. Operational editions differ from checklist coverage; reconcile subject mappings, special editions and artwork eligibility before release. Code inspection is not an end-to-end test. Next: reconcile edition/checklist mapping and verify access controls and isolated pack opening tests. No live records changed.

## Audit 003 — Checklist alignment
2026-12-25. Matched by set_id, subject_key=subject_id and variant. All 1,056 player and 76 Other editions match checklist quantities. 87 unmatched operational editions are 29 DONK card identities (9 D26 event and 20 DB base-series identities), each Base 500, Gold 5, Black 1. These require explicit card-identity crosswalk, not deduplication by driver name. 112 checklist-only subjects are all marked candidate, including 20 DONK drivers; do not automatically mint candidates. All 1,219 operational editions have nonempty front references, zero explicit back references; file quality, existence and authorized rendering remain unverified. Preserve distinct DONK series. No live changes. Next: crosswalk DONK card IDs, confirm candidate inclusion and inspect artwork eligibility and access controls.

## Audit 004 — DONK crosswalk
2026-12-25. All 20 DB-series driver names match exactly one checklist driver. Crosswalk in DB-001 through DB-020 order: FS26-0360, FS26-0361, FS26-0362, FS26-0363, FS26-0364, FS26-0365, FS26-0366, FS26-0367, FS26-0368, FS26-0369, FS26-0370, FS26-0371, FS26-0266, FS26-0272, FS26-0282, FS26-0295, FS26-0338, FS26-0346, FS26-0355, FS26-0376. Preserve nine D26 event designs as separate card identities. Each DB and D26 design has Base 500, Gold 5, Black 1. Total 14674 copies. Checklist candidate quantities still require correction and event-specific rows; crosswalk is documented, not applied to database. Remaining 92 non-DONK candidate subjects require inclusion review. Direct ownership table read/update denied to anonymous and authenticated roles; RPC authorization and end-to-end tests pending. No database mutations.

## Audit 005 — Private artwork delivery
2026-12-25. Existing private artwork master table contains 293 nonempty r2 master records. Owner-only pair retrieval joins these to operational subject IDs: 1143 of 1219 editions match, covering 264 players and 29 DONK designs. Remaining 76 editions belong to 19 Other subjects. Owner checks present in artwork pair and card code functions; no-store response header in pair function. This is reference and byte-presence verification, not visual QA or end-to-end delivery verification. Preserve existing masters; investigate alternate artwork delivery for Other subjects before declaring missing art. DONK checklist corrections remain pending. No database mutations.

## Audit 006 — Personality artwork delivery
2026-12-25. All 76 editions for the 19 Other subjects use a separate private people-art mechanism. All 76 have nonempty variant-front and shared-back matches. Owner-only retrieval function inspected. Combined with 293 r2 masters, all 1219 operational editions have private artwork references backed by nonempty bytes. This is not visual QA, variant rendering verification, or end-to-end delivery testing. No database mutations. DONK checklist corrections and remaining candidate inclusion review still pending. Next: inspect artwork format/dimensions and client delivery routing, then reconcile checklist metadata.

## Audit 007 — Artwork format and dimensions
2026-12-25. Read-only WebP header inspection: all 293 r2 paired masters are 1300x910; all 113 people-art face records are 850x1190. 406 files inspected. Dimensions are consistent within each delivery system. Header inspection does not prove complete image decoding, physical card cropping, correct stats, identity, variant appearance or photographic quality. Preserve existing assets. Next: inspect client routing and visual samples, reconcile DONK checklist metadata and remaining candidates. No database mutations.

## Audit 008 — Collector book routing
2026-12-25. Reviewed book.html and scripts/collector-book.js. Existing owner-only paired artwork retrieval validates edition, serial, variant, quantity and decoded 1300x910 dimensions, then renders both faces. Personality branch uses separate owner-only face retrieval. Physical-copy overrides and public/sample fallbacks exist and need regression testing. No live browser test performed. No code or inventory changes. Next: reconcile checklist quantities and validate override behavior and pack reveal routes.

## Audit 009 — Frozen checklist correction
2026-12-25. Verified all 20 DONK checklist drivers have Base 1000 only; operational DB-series editions have Base 500, Gold 5, Black 1. Attempted atomic checklist-only upsert using verified name mapping. Database rejected it with frozen-set guard; no changes committed. Preserve freeze, do not bypass. Document corrected quantities as reconciliation overlay pending authorized correction mechanism. Nine D26 event identities remain distinct. Operational inventory already correct.

## Audit 010 — Rewards and packs
2026-12-25. No pack rows or ownership history events at audit time. Visit function awards welcome and UTC distinct-day milestones 3/7/30, plus first two approved claims/notes combined. Important: award grants 100 collection credits, not a direct pack; buy_pack redeems 100 credits, locks account/set, checks release, reserves capacity for unopened packs and handles repeated request IDs. Board review function checks authorization and pending status. Birthday purchase excluded; birthday award path still unverified. Code review only; no live pack consumption. Next: verify credit uniqueness, birthday award and trading functions; test with isolated accounts.

## Audit 011 — Birthday and credit integrity
2026-12-25. Credit ledger and reward credits enforce unique owner/reward keys. Birthday delivery function schedules annual gift, reserves five regular cards, creates a separate quantity-one birthday edition and copy; pack-open trigger assigns insert on first open. Active scheduled birthday job runs every ten minutes. Current birthday design uses shared Montoya artwork with unique issue metadata, not verified distinct artwork per recipient. Only FIELDSTOCK regular set released; birthday set releases on first gift. Code and configuration reviewed; scheduler execution history, visual insert uniqueness and end-to-end six-card reveal pending. No live changes.

## Audit 012 — Collector trading and ownership
2026-12-25. GitHub repository read/write permissions and live Supabase SQL connectivity confirmed. Reviewed listing, proposal and response functions. Ownership validation, session checks, offer expiry, duplicate-offer handling, ordered copy locks, pending-transfer checks, atomic exchange, code regeneration and two ownership-history records are present. Zero live trade offers and listings. Legacy and newer listing functions differ in eligibility checks; verify listing cleanup, competing offers, published showcase status and end-to-end behavior with isolated accounts. Code review only, not certification. No database mutations. Next: audit direct transfers, ownership cleanup and collector authorization regression.

## Audit 013 — Direct transfers, ownership cleanup and collector authorization
2026-12-26 ET. Recovered the existing register through Audit 012; both connectors live. Read-only review confirms direct transfer request/accept/cancel checks, recent authentication for request and acceptance, owner-only code retrieval, code rotation and ownership-history insertion. Two owner-change triggers are installed and both delete the prior trade listing, resolving the Audit 012 cleanup question at code/schema level. Legacy and newer listing eligibility remain inconsistent. Review and align eligibility and pending-offer lifecycle before release; verify old-owner access revocation and recipient access with isolated accounts. No production inventory or ownership mutations. End-to-end and concurrency regression tests remain pending. Security implementation details withheld from public register. Next: isolated collector regression and fantasy rewards audit.
