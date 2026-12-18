# RiyaX Document Studio

A frontend-only Business Document Generator built with React, Vite, Tailwind CSS, Lucide Icons, jsPDF, and html2canvas — tailored for **RiyaX** (*Your Vision. Our Technology.*).

## Features
- **9 Professional Document Types**: Invoice, Quotation / Estimate, Payment Receipt, Proforma Invoice, Project Proposal, Payment Reminder, Work Agreement, Project Handover Document, and Website Maintenance Agreement.
- **Split-Screen Live Editor & A4 Preview**: Instant live updates on A4 paper layout (`794px` portrait proportions) with zoom controls and mobile-responsive stacking.
- **Indian Currency & Words**: Automatic `en-IN` INR formatting (`₹28,000`) and formal Indian English amount-in-words (`Rupees Twenty-Eight Thousand Only.`). Tax is optional and disabled by default.
- **Quotation to Invoice Conversion**: Convert any quotation into a new invoice with a fresh `INV-XXX` number while preserving the original quotation.
- **Multi-Page Vector PDF & Print Export**: Pure vector `jsPDF` output with embedded Unicode fonts (`NotoSans` & `CormorantGaramond` for crisp `₹` currency and selectable/searchable text), transparent PNG logo rendering, vector tables, continuation headers, and `Page X of Y` numbering — plus clean `@media print` A4 printing.
- **100% Local Persistence**: Business profile, logo/signature uploads, numbering sequences, and generated documents are stored in browser `localStorage` with JSON backup/restore.

## Getting Started
```bash
npm install
npm run dev
```

To use your RiyaX logo, open **Business Profile** in the sidebar and upload your logo and signature image files (stored locally without cropping or distortion).
