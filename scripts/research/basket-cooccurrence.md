# Internal research: invoice co-purchase

Use the original [UCI Online Retail dataset](https://doi.org/10.24432/C5BW33) (Daqing Chen, 2015, CC BY 4.0), exported to UTF-8 CSV with original headers. This tool does not download, publish, or retain raw transactions. Run manually:

```sh
node scripts/research/basket-cooccurrence.mjs --input /private/retail.csv --output /private/retail-pairs.json --mode sample
```

Select complete-export only after verifying full coverage. Neither mode verifies the original source's integrity or completeness automatically. Sample mode drops boundary invoices, since first/last may be truncated. Filter positive paid goods, UK invoices, five-digit SKU with optional uppercase suffix, exclude cancellations and fees; the filter is conservative and does not net later returns. Count each SKU once per invoice, then compute directed conditional rates from shared invoice count. Include only pairs observed in at least five invoices, and do not infer zeros from omitted pairs. Do not persist raw invoice numbers or customer IDs. Keep outputs outside public and dist. Do not commit raw files. This single historical gift retailer includes wholesalers; it cannot identify taste profiles or current markets. The full original data has not been run in this chat. A public mirror's first 500 rows were independently explored as a pilot, but that is not full-population evidence. Verify provenance and release conditions before any public projection.
