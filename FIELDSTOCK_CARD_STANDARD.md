# FIELDSTOCK card presentation

Every GLB collectible card must look like a photograph of a tangible printed card lying on a flat surface. This applies to baseball players, DONK drivers and future collectible artifacts.

Use cream cardstock, sharp corners, visible paper thickness, natural contact shadows, subtle printed grain, navy ink and restrained gold FIELDSTOCK branding. Show the whole physical card and a narrow margin of tabletop. Preserve established identities and artwork. Avoid flat digital panels, floating interface tiles, plastic frames or exaggerated distressing.

Rafael Montoya’s birthday card in `assets/fieldstock/birthday/rafael-montoya-table.webp` is the visual reference for every front and back, including cards in packs, books, team pages and previews. Surfaces and camera setups may vary by card. Inspect the face itself at collector size. The player photo, ink, type and foil should share one light source and look printed into the same stock. The tabletop is secondary.

Use complete finished-card photography wherever it exists, retaining the original borders, lettering and surface. Preserve readable names and stats, the correct copy’s markings, and accessible two-sided interaction. Claim controls sit outside the photographed object.

Donny Miles is the Albuquerque driver's public name. Existing `DONK-PERK-O-LATA` identifiers remain stable to preserve claim history and links; they are internal identifiers, not display names.

## 2026 editions and physical print proofs

Keep the approved layout and player identity across editions. The Base is matte cream stock; Refractor has natural silver diffraction; Gold uses metallic gold foil; Black 1/1 has obsidian chrome, gold lettering and a restrained prismatic cut edge. The material must communicate the edition without relying on an interface label. Front and back artwork should be photographs of tangible cards, with physical edges, contact shadows, paper texture and naturally reflected light.

Every edition numbered to 100 or fewer carries a foil-stamped serial on the card itself, in plain form: `41/100`, `7/25`, `1/1`. Do not pad with leading zeros. The public serial is separate from the private 16-digit ownership code.

A photographic proof with a baked-in serial is only valid for that exact copy. `facts.physical_copies` maps serials to their photographed front/back paths. Never reuse a `1/1` photograph for copy `another edition`. The pack, collector book and card inspector use the same mapping. Photographs, player information and stamp numbers must be checked before a print is accepted.

The 2026 player plan has 264 players across 16 clubs and four editions per player: Base /500, Refractor /100, Gold /25 and Black 1/1. The 1,056 player editions are draft production records. Planning these rows does not mint cards or approve unfinished artwork. Other universe artifacts remain separately reviewed checklist candidates.

Unnumbered Base photographs can be shared between copies through `facts.photographic_master.front` and `.back`, only for editions above /100. Numbered editions always resolve artwork by exact serial. All five preview cards now have photographic fronts and backs.

## Releasing additional people

Completion includes the checklist, private art, edition records, pack inventory and an owner-view test. Every new person enters the existing five-card FIELDSTOCK pool. Keep the original player checklist and earlier print runs intact.

1. Review all four 5:7 fronts and the shared back. Check identity, lettering and square corners. Leave Refractor and Gold unnumbered in the master. The collector view stamps the assigned serial. Black carries its own 1/1.
2. Keep Base.webp, Refractor.webp, Gold.webp, Black.webp, Back.webp and profile.json together outside the public repository. The profile has string fields number, slug, name, team_slug, team_name, photo (public portrait path under assets/), bio, plus facts and statistics objects. Give each person a unique printed number.
3. With an authorized admin psql connection, run `python3 scripts/issue-person.py PRIVATE_DIRECTORY` to rehearse and roll back. Review all four ranges. Add `--issue` once to commit. The private issuer adds a new internal index, four editions and 626 serials atomically. Never edit existing print runs or mint replacements on retry.
4. Verify the People selector, the release inventory and the owner-only flip in a test session. Check the public view uses the portrait. Keep cards out of the public repository and never use production packs for tests.

The schema in supabase/fieldstock-people.sql installs once. Future people require no changes to the selector or pack draw.

## League identification on card backs

Use the red and navy home plate artwork from `GLB_white.png` for the league mark on People backs. Place the same source artwork on each shared back, preserving its proportions, lettering and baseball. Check the finished print against the source before issuing any editions. Do not substitute a globe or a new wordmark. Existing text-only GLB footers on player and DONK templates remain in use.
