/**
 * Print stylesheet for /revision. Rendered only while the revision page is
 * mounted, so these rules never affect other routes. `beforeprint` also opens
 * every self-check <details> so answers print, with a CSS fallback here.
 */
export const REVISION_PRINT_CSS = `
@media print {
  @page { margin: 14mm; }

  html, body {
    background: #ffffff !important;
    color: #000000 !important;
  }

  .site-navbar,
  .site-footer,
  .site-footer *,
  .site-navbar *,
  [data-print-hidden="true"] {
    display: none !important;
  }

  .revision-page {
    padding: 0 !important;
    margin: 0 !important;
    background: #ffffff !important;
    color: #000000 !important;
  }

  .revision-page .page-container {
    max-width: none !important;
    width: 100% !important;
    margin: 0 !important;
    padding: 0 !important;
  }

  .revision-page .revision-hero {
    border: 0 !important;
    border-bottom: 1px solid #9ca3af !important;
    border-radius: 0 !important;
    background: #ffffff !important;
    box-shadow: none !important;
    padding: 0 0 8px !important;
    margin: 0 0 12px !important;
  }

  .revision-page .revision-hero * {
    color: #000000 !important;
    -webkit-text-fill-color: #000000 !important;
    background-image: none !important;
    text-shadow: none !important;
    box-shadow: none !important;
  }

  .revision-page .revision-hero h1 {
    font-size: 24pt !important;
    line-height: 1.1 !important;
  }

  .revision-page .revision-hero p {
    color: #1f2937 !important;
    max-width: none !important;
  }

  .revision-page .revision-hero .csc-kicker::before {
    display: none !important;
  }

  .revision-page .revision-sheet-body {
    padding: 10px 12px 12px !important;
  }

  .revision-page .revision-sheet {
    background: #ffffff !important;
    color: #000000 !important;
    border: 1px solid #6b7280 !important;
    border-radius: 8px !important;
    box-shadow: none !important;
    overflow: visible !important;
    break-inside: auto;
    page-break-inside: auto;
    margin: 0 0 14px !important;
    padding: 0 !important;
  }

  .revision-page .revision-sheet header,
  .revision-page .revision-sheet details[data-revision-qa],
  .revision-page .revision-sheet section > ul > li,
  .revision-page .revision-sheet section .grid > div {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .revision-page .revision-sheet h2,
  .revision-page .revision-sheet h3 {
    break-after: avoid;
    page-break-after: avoid;
  }

  .revision-page .revision-sheet * {
    color: #000000 !important;
    border-color: #9ca3af !important;
    background-color: transparent !important;
    box-shadow: none !important;
    text-shadow: none !important;
  }

  .revision-page .revision-sheet a {
    text-decoration: underline !important;
  }

  .revision-page .revision-sheet [class*="bg-"] {
    background-color: transparent !important;
  }

  .revision-page .revision-sheet details[data-revision-qa]::details-content {
    content-visibility: visible !important;
    display: block !important;
  }

  .revision-page .revision-sheet details[data-revision-qa] > summary ~ *,
  .revision-page .revision-sheet details[data-revision-qa]:not([open]) > *:not(summary) {
    display: block !important;
  }

  .revision-page .revision-sheet details[data-revision-qa] > summary {
    list-style: none !important;
  }

  .revision-page .revision-sheet [data-print-hide-icon="true"] {
    display: none !important;
  }

  .revision-page .revision-print-hidden {
    display: none !important;
  }
}
`;
