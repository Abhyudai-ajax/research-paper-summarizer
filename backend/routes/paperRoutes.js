import express from 'express';
import multer from 'multer';
import {
  getPapers,
  getPaperById,
  uploadPaper,
  generateSummary,
  generateConcepts,
  generateFlashcards,
  generateQuiz,
} from '../controllers/paperController.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname?.toLowerCase().endsWith('.pdf')) {
      cb(null, true);
      return;
    }
    cb(new Error('Only PDF files are allowed.'), false);
  },
});

router.get('/papers', getPapers);
router.get('/papers/:id', getPaperById);
router.get('/concepts/:paperId', generateConcepts);
router.post('/upload', upload.single('pdf'), uploadPaper);
router.post('/papers/upload', upload.single('pdf'), uploadPaper);
router.post('/summary', generateSummary);
router.post('/flashcards', generateFlashcards);
router.post('/quiz', generateQuiz);
router.post('/papers/:id/summary', generateSummary);
router.post('/papers/:id/flashcards', generateFlashcards);
router.post('/papers/:id/quiz', generateQuiz);

export default router;
