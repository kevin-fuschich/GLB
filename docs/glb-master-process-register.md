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
