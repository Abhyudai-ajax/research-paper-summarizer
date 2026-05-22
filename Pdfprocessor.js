const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');

/**
 * Extract text content from a PDF file path.
 * Returns { text, pageCount, wordCount }
 */
async function extractTextFromPDF(filePath) {
  try {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);

    const text = data.text || '';
    const pageCount = data.numpages || 0;
    const wordCount = text.split(/\s+/).filter(Boolean).length;

    return { text, pageCount, wordCount };
  } catch (err) {
    console.error('PDF extraction error:', err.message);
    throw new Error('Failed to extract text from PDF: ' + err.message);
  }
}

/**
 * Extract a likely title from the first few lines of text.
 */
function extractTitleFromText(text) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  // Heuristic: first non-trivial line is often the title
  for (const line of lines.slice(0, 10)) {
    if (line.length > 10 && line.length < 200) return line;
  }
  return 'Untitled Paper';
}

/**
 * Delete a temporary file safely.
 */
function cleanupFile(filePath) {
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (err) {
    console.warn('Could not delete temp file:', filePath);
  }
}

module.exports = { extractTextFromPDF, extractTitleFromText, cleanupFile };