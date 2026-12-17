# FIELDSTOCK 2026 production checkpoint — 2026-12-16

## Requirements
264 players, 16 clubs. Physical card photographed on a surface, consistent dimensions and cropping, preserve established identities and official statistics. Birthday benchmark: assets/fieldstock/birthday/rafael-montoya-table.webp. Base 500; parallels /100, /25, /1. Public previews may remain public; owned assets require authorization. Do not change ownership or serials.

## Repository architecture
- data/teams/teams.json: club index.
- data/rosters/{team-slug}.json: canonical player identities, stable slugs and artwork references. Display names may differ from legacy slugs; do not rename identifiers.
- data/season/seasons.json: season index; 2026 stats in data/season/player-stats.json.
- scripts/player-cards.js: shared renderer, roster hydration, season statistics and legacy artwork mappings.
- data/cards/fieldstock-2026.json: design records.
- pack-preview.html and team pages use shared card renderer.
- assets/images/cards/fieldstock/: existing public card artwork.

## Saved progress
Renderer commit c47deb6a9ccf8b1c4c3f7562b6ed29d9f872a437: canonical roster front references prioritized. File readback verified; browser deployment not verified.

| Club | Players | Front references | Visual audit |
|---|---:|---:|---|
| Spokane | 26 | 26 | Sample inspected |
| Albuquerque | 16 | 0 | Pending |
| Fresno | 16 | 0 | Pending |
| St. Paul | 16 | 0 | Pending |
| Birmingham | 16 | 0 | Pending |
| Toledo | 16 | 0 | Pending |
| Triangle | 15 | 0 | Pending |
| Louisville | 16 | 0 | Pending |
| Vancouver | 16 | 0 | Pending |
| Monterrey | 16 | 4 | Sample inspected |
| Tijuana | 16 | 16 | All fronts and backs inspected; preserve identities; excessive wear and printed stats require correction |
| San Pedro | 16 | 0 | Pending |
| Santiago | 16 | 0 | Pending |
| Mayaguez | 16 | 0 | Pending |
| Taipei | 15 | 15 | All fronts inspected; preserve imagery; tabletop presentation required |
| Osaka | 16 | 16 | All fronts inspected; older branding and flat presentation require correction |

Zero front references does not prove artwork is absent: inspect other asset paths and design records. No replacement image production verified. Do not mark any team production-complete. Verify backs against final season data, protected asset delivery and actual pack/collection behavior before launch.
