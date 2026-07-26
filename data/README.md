# Data Folder

## Contents

- `csv/`: normalized source, assumption, driver, and historical-anchor CSV files.
- `database/astercloud_driver_forecast.sqlite`: reusable SQLite database.
- `tableau/`: Tableau-ready flat extracts generated from SQL views.
- `manifest.json`: generation metadata, row counts, seed, and CSV checksum.

## Rebuild

```bash
node scripts/generate_synthetic_data.mjs
./scripts/build_database.sh
./scripts/export_tableau.sh
```

## Notes

- All data is synthetic.
- Forecast outputs are calculated in SQL views.
- CSVs are generated with random seed `20260726`.
