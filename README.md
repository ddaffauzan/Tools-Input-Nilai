# DaffaFx — Student Grade Scanner

A new standalone project for reading student identity and grades from scanned documents, validating them against a student roster, and filling an uploaded Excel template.

## Current starter
- Responsive Indonesian dashboard.
- Upload Excel template and student roster.
- Browser-side workbook inspection using SheetJS.
- Camera/image upload and OCR prototype using Tesseract.js.
- Initial NIM/name validation flow with explicit mismatch statuses.
- Excel export prototype.

## Important implementation status
This is the first UI/prototype commit, not a finished AI product. Generic OCR extraction and arbitrary-template mapping are not yet reliable enough for real grading. The current export prototype must be upgraded before production use: preserve workbook formatting, formulas, merged cells, sheet layout, and other workbook features. Do not use it as the authoritative gradebook yet.

## Planned engineering milestones
1. Template analyzer: inspect every sheet, identify tables/header rows, locate student identity and grade columns, and allow manual confirmation when uncertain.
2. Roster matching: use NIM as primary key and name as secondary validation; detect missing IDs, name conflicts, duplicates, and ambiguous matches.
3. Scan understanding: OCR plus AI-assisted document/table interpretation for varied layouts and handwritten/printed text; retain source image and confidence for review.
4. Safe review queue: never write unresolved records; show exact reason and require human confirmation.
5. Template-preserving writer: write only approved cell values into the original workbook without rebuilding the workbook from a plain array.
6. QA: test with different real-world templates and scans, including complex formatting and multi-sheet workbooks.

## Deploy
Static starter page can be deployed to Vercel from the repository root. External CDN libraries are used in this prototype.
