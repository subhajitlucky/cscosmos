const BASE_PREVIEW_CSS = `html { color-scheme: light; }
body {
  margin: 0;
  padding: 24px;
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  line-height: 1.5;
  color: #0f172a;
  background: #ffffff;
}`;

/**
 * Builds the sandboxed preview document for CSS lessons.
 *
 * Only a minimal body baseline is injected so lessons about the box model,
 * margins, and display modes keep the browser's real default behavior.
 */
export function buildCssPreviewDocument(html: string, css: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>CSS lesson preview</title>
  <style>
${BASE_PREVIEW_CSS}
${css}
  </style>
</head>
<body>
${html}
</body>
</html>`;
}
