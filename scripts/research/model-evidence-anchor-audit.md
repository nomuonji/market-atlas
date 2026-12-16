# Internal model anchor audit

Use an authorized local export of a My Portal model (object or {model: object}). Keep private exports outside the repository. This utility only reads versioned public JSONs and local inputs; no network requests, no model writes. Example:

```sh
node scripts/research/model-evidence-anchor-audit.mjs --sources=spec,commercial,hobby,hhkb,board,media /private/model.json
```

Defaults to all 11 supported public named-data adapters. It emits model IDs/versions, counts, public matching labels and case counts, not private URLs, unmatched names, or case content. Output is internal research only. Never copy raw model exports or output into public/ or dist/. An exact normalized label is an identity-review candidate, not proof of same product variant or common consumers. No aliases or partial names are merged; for example YouTube is not YouTube Premium, U-NEXT is not the combined U-NEXT/Paravi survey label, and ito is not the entire ito series. No market statistics are attached to private individuals. Review original denominators and source context before use.
