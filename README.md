# Market Atlas

Evidence-linked market knowledge for humans and agents. Research prototypes: Japanese romance and marriage, coffee equipment choice, and reported creator campaign outcomes.

Node 20+: npm test, npm run build, npm run dev (Python 3). Build output dist/. No runtime dependencies. Research prototype is noindex until release review.

## Data and interface
public/data/romance-jp-v0.1.json is a curated public projection. Public aggregate facts from the official 2025 National Fertility Survey; source/terms linked. Data selected and restructured by Market Atlas. Individual question denominators and precise cohort details remain unverified. Five observations, three unknown dimensions, three marketing hypotheses. No private records or personal profiles. No revenue claims. model.mjs provides selection, validation and stable-ID retrieval; HTTP JSON is the initial read interface, not yet an MCP server.

The public entry point for agents is `data/catalog.json`: versioned dataset paths, evidence type, intended use and limitations. The production artifact is `dist/`, built from an explicit file allowlist (not a copy of the entire public directory). Do not deploy the repository root or use the development server as production. The noindex prototype does not imply market-effect validation or an unrestricted source-data license. Hosting configuration and public release remain subject to the existing authorization and evidence gates.

## Production verification
The initial Cloudflare Pages deployment uses the explicit dist allowlist. Run `node scripts/check-production.mjs` from a network-connected environment against the current published snapshot. It checks actual HTTP status, JSON against the checkout, noindex on all three pages, and genuine 404 responses for excluded paths (including an obsolete dataset). The dedicated GitHub Actions workflow runs on changes to this verification script/workflow, or manually; it does not deploy, change hosting settings, or use credentials. Run against the published commit; an unpublished data change is expected to fail the snapshot check.

## Next
Check detailed tables, expand evidence for content taste and payment, test real marketing application, publish and connect agents. No invented distributions, personal targeting, or private database export.
