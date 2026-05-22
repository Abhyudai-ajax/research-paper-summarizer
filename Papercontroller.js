const path = require('path');
const Paper = require('../models/Paper');
const { extractTextFromPDF, extractTitleFromText, cleanupFile } = require('../utils/pdfProcessor');
const {
  generateSummary,
  generateConcepts,
  generateFlashcards,
  generateQuiz,
} = require('../utils/groqAPI');

// ─── POST /api/upload ─────────────────────────────────────────
// Accepts a PDF, extracts text, runs all AI generation, saves to DB.
const uploadPaper = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded. Send a PDF as multipart/form-data with key "pdf".' });
  }

  const filePath = req.file.path;
  let paper;

  try {
    // 1. Extract text from PDF
    const { text, pageCount, wordCount } = await extractTextFromPDF(filePath);
    const title = extractTitleFromText(text);

    // 2. Create paper record (processing state)
    paper = await Paper.create({
      title,
      author: req.body.author || 'Unknown Author',
      date: new Date().toISOString().split('T')[0],
      status: 'processing',
      rawText: text,
      pageCount,
      wordCount,
    });

    // 3. AI generation
    const summary = await generateSummary(text);
    const concepts = await generateConcepts(text);
    const flashcards = await generateFlashcards(summary, concepts);
    const quizzes = await generateQuiz(summary, concepts);

    // 4. Update paper with results
    paper.summary = summary;
    paper.concepts = concepts;
    paper.flashcards = flashcards;
    paper.quizzes = quizzes;
    paper.status = 'ready';
    await paper.save();

    cleanupFile(filePath);
    return res.status(201).json({ success: true, paper });
  } catch (err) {
    console.error('uploadPaper error:', err.message);
    cleanupFile(filePath);
    if (paper) {
      paper.status = 'error';
      paper.errorMessage = err.message;
      await paper.save().catch(() => {});
    }
    return res.status(500).json({ error: err.message });
  }
};

// ─── POST /api/summary ────────────────────────────────────────
// Re-generate summary for an existing paper.
const regenerateSummary = async (req, res) => {
  try {
    const { paperId } = req.body;
    const paper = await Paper.findById(paperId);
    if (!paper) return res.status(404).json({ error: 'Paper not found' });

    const summary = await generateSummary(paper.rawText);
    paper.summary = summary;
    await paper.save();
    return res.json({ success: true, summary });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ─── POST /api/flashcards ─────────────────────────────────────
// Re-generate flashcards for an existing paper.
const regenerateFlashcards = async (req, res) => {
  try {
    const { paperId } = req.body;
    const paper = await Paper.findById(paperId);
    if (!paper) return res.status(404).json({ error: 'Paper not found' });

    const flashcards = await generateFlashcards(paper.summary, paper.concepts);
    paper.flashcards = flashcards;
    await paper.save();
    return res.json({ success: true, flashcards });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ─── POST /api/quiz ───────────────────────────────────────────
// Re-generate quiz for an existing paper.
const regenerateQuiz = async (req, res) => {
  try {
    const { paperId } = req.body;
    const paper = await Paper.findById(paperId);
    if (!paper) return res.status(404).json({ error: 'Paper not found' });

    const quizzes = await generateQuiz(paper.summary, paper.concepts);
    paper.quizzes = quizzes;
    await paper.save();
    return res.json({ success: true, quizzes });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ─── GET /api/all ─────────────────────────────────────────────
const getAllPapers = async (req, res) => {
  try {
    const papers = await Paper.find().sort({ createdAt: -1 }).select('-rawText');
    return res.json({ success: true, papers });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ─── GET /api/paper/:paperId ──────────────────────────────────
const getPaper = async (req, res) => {
  try {
    const paper = await Paper.findById(req.params.paperId).select('-rawText');
    if (!paper) return res.status(404).json({ error: 'Paper not found' });
    return res.json({ success: true, paper });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ─── DELETE /api/paper/:paperId ───────────────────────────────
const deletePaper = async (req, res) => {
  try {
    const paper = await Paper.findByIdAndDelete(req.params.paperId);
    if (!paper) return res.status(404).json({ error: 'Paper not found' });
    return res.json({ success: true, message: 'Paper deleted' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = {
  uploadPaper,
  regenerateSummary,
  regenerateFlashcards,
  regenerateQuiz,
  getAllPapers,
  getPaper,
  deletePaper,
};