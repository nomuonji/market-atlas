# Market Atlas

Evidence-linked market knowledge for humans and agents. Initial slice: Japanese romance and marriage.

Node 20+: npm test, npm run build, npm run dev (Python 3). Build output dist/. No runtime dependencies. Research prototype is noindex until release review.

## Data and interface
public/data/romance-jp-v0.1.json is a curated public projection. Public aggregate facts from the official 2025 National Fertility Survey; source/terms linked. Data selected and restructured by Market Atlas. Individual question denominators and precise cohort details remain unverified. Five observations, three unknown dimensions, three marketing hypotheses. No private records or personal profiles. No revenue claims. model.mjs provides selection, validation and stable-ID retrieval; HTTP JSON is the initial read interface, not yet an MCP server.

## Next
Check detailed tables, expand evidence for content taste and payment, test real marketing application, publish and connect agents. No invented distributions, personal targeting, or private database export.
