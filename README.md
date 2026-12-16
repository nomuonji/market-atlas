# Market Atlas

Evidence-linked market knowledge for humans and agents. Research prototypes: Japanese romance and marriage, coffee equipment choice, and reported creator campaign outcomes.

Node 20+: npm test, npm run build, npm run dev (Python 3). Build output dist/. No runtime dependencies. Research prototype is noindex until release review.

## Taste space
The main interactive map compares twelve conditional consumer-model hypotheses anchored to public named products, works, and services. ENTRY GRADE and RG compare two offerings of one character at different entry/structural-depth positions. Named hobby paths use separately sourced company-reported cumulative sales/shipment metrics and documented product/store/event links. Campaign entry requirements are conditions, not measured consumer actions. Five independent qualitative axes, switchable axis pairs, market/search/feature filters, a synchronized five-axis matrix, explicit cross-market per-axis contrasts, pinned comparison, and a selected-model relationship diagram. Matrix color describes editorial bands, not consumer prevalence. Contrasts preserve unknowns and never compute a composite similarity score. Positions describe public offering features, not measured consumer preferences. Model size/within-cell position is not population size or distance. Only the two existing corporate outcome records carry reported shipment/sales metrics; other links describe provider offerings, not transactions. No private model corpus, personal taste, or inferred audience overlap is published.

## Visual atlas
The homepage maps measured leisure participation against its historical change, and displays named company-reported campaign connections. The 21 selected 2021 activities are not mutually exclusive consumer segments; two historical comparisons are deliberately missing. The public datasets do not yet measure joint taste clusters or their population shares. The 2025 digital behavior atlas adds 54 published age-group rates from Statistical Yearbook of Japan 76, table 12-7 (Communications Usage Trend Survey): six activity categories across nine adult age groups. Source table and use terms linked; underlying CSV and exact denominators unverified. Separate marginal rates, not individual co-use or attributed conversion. Source: Statistics Bureau, 2021 Survey on Time Use and Leisure Activities, table 4-3. Editorial grouping is not statistical clustering.

## Data and interface
public/data/romance-jp-v0.1.json is a curated public projection. Public aggregate facts from the official 2025 National Fertility Survey; source/terms linked. Data selected and restructured by Market Atlas. Individual question denominators and precise cohort details remain unverified. Five observations, three unknown dimensions, three marketing hypotheses. No private records or personal profiles. No revenue claims. model.mjs provides selection, validation and stable-ID retrieval; HTTP JSON is the initial read interface, not yet an MCP server.

The public entry point for agents is `data/catalog.json`: versioned dataset paths, evidence type, intended use and limitations. The production artifact is `dist/`, built from an explicit file allowlist (not a copy of the entire public directory). Do not deploy the repository root or use the development server as production. The noindex prototype does not imply market-effect validation or an unrestricted source-data license. Hosting configuration and public release remain subject to the existing authorization and evidence gates.

## Production verification
The initial Cloudflare Pages deployment uses the explicit dist allowlist. Run `node scripts/check-production.mjs` from a network-connected environment against the current published snapshot. It checks actual HTTP status, JSON against the checkout, noindex on all three pages, and genuine 404 responses for excluded paths (including an obsolete dataset). The dedicated GitHub Actions workflow runs on changes to this verification script/workflow, or manually; it does not deploy, change hosting settings, or use credentials. Run against the published commit; an unpublished data change is expected to fail the snapshot check.

## Next
Check detailed tables, expand evidence for content taste and payment, test real marketing application, publish and connect agents. No invented distributions, personal targeting, or private database export.

Named media comparison: 2024 IICP survey overview chapter 5-1, six adult age bands and seven named services (42 self-reported rates with cohort n). Historical snapshot, not 2025 or actual channel-follow overlap. Primary published table text verified; screenshot and newer primary report inaccessible. Numeric facts independently displayed with source attribution, no original charts or prose.
