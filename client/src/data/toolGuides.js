// Examples describe supported workflows; keep them alongside the tool UI.
export const toolGuides = {
  '/tools/pdf-converter': {
    title: 'How to convert a document or image to PDF',
    intro: 'Use PDF when you want to share a document with a fixed page layout. This converter accepts Word, Excel, PowerPoint, Markdown, plain text, and JPG or PNG images. Conversion creates a new PDF; keep the original file if you need to edit its structure later.',
    steps: ['Choose Convert and add your files. You can select up to five files, with a 75 MB limit per file and a 95 MB combined limit.', 'Start conversion, then open the preview. Check every page before downloading, especially tables, page breaks, images, and unusual fonts.', 'Download the PDF and open the saved copy to confirm that it is readable. Use View PDF when you only need to read an existing PDF.'],
    example: 'For example, turn a two-page DOCX meeting agenda into a PDF before sending it to attendees. Check that the second page starts at the intended heading and that any hyperlinks still point to the right destination. For a photograph, rotate it correctly before uploading and check its orientation in the PDF preview.',
    checks: ['If a spreadsheet is too wide, use the Excel to PDF tool to select landscape orientation and fit columns to page width.', 'Missing fonts and complex document layouts can change line wrapping. Simplify the source layout or use a commonly available font, then compare the result.', 'This tool creates PDFs and displays them. It does not convert PDF pages into editable Word documents. Files for conversion are processed on the server; see the Privacy Policy before uploading.'],
    guide: ['/blog/essential-pdf-tools-for-your-needs', 'Choose between PDF conversion, extraction, and compression'],
    next: ['/tools/excel-pdf', 'Convert a spreadsheet with page layout controls'],
  },
  '/tools/excel-pdf': {
    title: 'Choose the right Excel and PDF conversion',
    intro: 'Excel to PDF preserves a spreadsheet as pages for reading and sharing. PDF to Excel attempts to recover table cells into an editable XLSX workbook. These operations serve different purposes: a PDF contains positioned text and graphics, rather than the original spreadsheet formulas and worksheet structure.',
    steps: ['Select Excel to PDF or PDF to Excel, then choose one supported file smaller than 20 MB.', 'For Excel output to PDF, choose paper size and orientation, then decide whether to fit all columns to the page width. For PDF extraction, start with Automatic table detection.', 'Convert the file and review the result. For extracted tables, use the table preview to inspect rows and columns before downloading the workbook.'],
    example: 'For a sales sheet with twelve columns, try landscape orientation with Fit all columns to page width enabled. Review the PDF at normal reading size: fitting a very wide sheet can make the type too small. When recovering a price list from a PDF, compare product codes and decimal amounts against the original page before using the spreadsheet.',
    checks: ['PDF extraction supports up to 50 pages and works best with selectable text. Scanned pages need OCR first; changing table detection will not recognize text in an image.', 'If a table has visible grid lines, try Border lines detection. For columns aligned with spaces, try Borderless / aligned text if Automatic misses the structure.', 'Merged cells, multiline headings, and repeated page headers can produce extra rows or shifted columns. Check totals, dates, leading zeros, and negative values manually.', 'PDF extraction cannot restore original formulas or exact formatting. Keep the original workbook when formulas matter.'],
    guide: ['/blog/essential-pdf-tools-for-your-needs', 'Understand PDF conversion and table extraction'],
    next: ['/tools/file-compressor', 'Reduce a PDF file size after checking its layout'],
  },
  '/tools/json-formatter': {
    title: 'Format and validate JSON without changing its meaning',
    intro: 'Use the JSON formatter to make an API response, configuration file, or exported dataset easier to inspect. Indentation shows the nesting of objects and arrays. Formatting improves readability; validation checks JSON syntax, rather than whether the data meets your application’s requirements.',
    steps: ['Paste JSON into the input. Keep a copy of the original before trying repair or editing values.', 'Format the input and choose an indentation size. Inspect nested arrays and objects, or use the analysis view to understand the structure.', 'Copy or download the result. Use minify when you need compact JSON, then verify the output in the application that will consume it.'],
    example: 'Input: {"name":"Ada","roles":["editor","reviewer"],"active":true}. Formatting puts each property on its own line and indents the roles array. The strings, boolean, and array order should stay the same. A customer code such as "00127" must remain a quoted string if its leading zeros matter.',
    checks: ['JSON requires double-quoted property names and strings. Trailing commas, comments, and single-quoted strings are common reasons parsing fails.', 'Repair can make a malformed snippet parseable, but it may need to infer what you meant. Compare repaired values and punctuation with the original.', 'Valid JSON can still contain an incorrect date, a missing required field, or duplicate property names. Check the consuming API’s schema separately.', 'Formatting runs in your browser. Large documents can still use substantial memory; avoid pasting unnecessary fields or unrelated records.'],
    guide: ['/blog/understanding-json-formatting', 'Read the JSON formatting and validation guide'],
    next: ['/tools/url-encoder', 'Encode a value before placing it in a URL parameter'],
  },
  '/tools/markdown-to-docx': {
    title: 'Turn Markdown notes into an editable Word document',
    intro: 'Convert Markdown when your source is plain text but the recipient needs a DOCX file for review or editing. Headings, lists, tables, code blocks, and supported math can become document content. Keep the Markdown source so you can revise and regenerate the document consistently.',
    steps: ['Paste your Markdown or choose the upload mode for a Markdown file. Use the preview to check heading levels, lists, and table structure.', 'Start the DOCX conversion. Download the generated Word document when processing finishes.', 'Open the saved file in your word processor and review page breaks, table widths, equations, and links before sharing it.'],
    example: 'Start a short report with "# Weekly report", add a paragraph, then use "## Results" for a section heading and "- Completed review" for a list item. Leave blank lines between blocks. For a table, include the header separator row so the converter can distinguish it from ordinary text.',
    checks: ['If a table becomes plain text, check the pipe separators and header separator row in the Markdown source.', 'Use fenced code blocks for snippets, and close each fence. An unclosed block can make the rest of the report appear as code.', 'Preview and Word use different layout engines. A table that fits the browser may need narrower columns or a different page layout in Word.', 'Conversion runs on the server. Review the Privacy Policy before submitting documents and keep a local copy of important source material.'],
    guide: ['/blog/text-case-conversion-made-easy', 'Review capitalization before sharing a document'],
    next: ['/tools/word-counter', 'Check the length of your draft'],
  },
};
