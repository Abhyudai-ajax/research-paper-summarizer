const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();

const {
  uploadPaper,
  regenerateSummary,
  regenerateFlashcards,
  regenerateQuiz,
  getAllPapers,
  getPaper,
  deletePaper,
} = require('../controllers/paperController');

// ─── Multer config (save PDF to /temp) ───────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../temp'));
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB max
});

// ─── Routes ───────────────────────────────────────────────────
// GET  /api/health              → health check (defined in server.js)
// POST /api/upload              → upload & process PDF
// POST /api/summary             → re-generate summary
// POST /api/flashcards          → re-generate flashcards
// POST /api/quiz                → re-generate quiz
// GET  /api/all                 → list all papers
// GET  /api/paper/:paperId      → get single paper
// DELETE /api/paper/:paperId    → delete paper

router.post('/upload', upload.single('pdf'), uploadPaper);
router.post('/summary', regenerateSummary);
router.post('/flashcards', regenerateFlashcards);
router.post('/quiz', regenerateQuiz);
router.get('/all', getAllPapers);
router.get('/paper/:paperId', getPaper);
router.delete('/paper/:paperId', deletePaper);

module.exports = router;