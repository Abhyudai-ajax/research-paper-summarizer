import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import { connectDB, getDBStatus } from './config/db.js';
import {
  getPapers,
  getPaperById,
  uploadPaper,
  generateFlashcards,
  generateQuiz
} from './controllers/paperController.js';

// Load Environment Variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors());

// Parse JSON and URL-encoded bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configure Multer for in-memory PDF uploads (15MB Limit)
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB max file size
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF documents are supported.'), false);
    }
  }
});

// Health check and environment diagnostics API
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    timestamp: new Date().toISOString(),
    database: getDBStatus() ? 'MongoDB' : 'Local JSON Fallback',
    aiProvider: process.env.GROQ_API_KEY ? 'Groq AI Active' : 'Local Dynamic Fallback'
  });
});

// Core API Routes
app.get('/api/papers', getPapers);
app.get('/api/papers/:id', getPaperById);
app.post('/api/papers/upload', upload.single('pdf'), uploadPaper);
app.post('/api/papers/:id/flashcards', generateFlashcards);
app.post('/api/papers/:id/quiz', generateQuiz);

// Error Handling Middleware for Multer or general exceptions
app.use((err, req, res, next) => {
  console.error('Express Error Handler:', err.message);
  return res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

// Initialize database connection and startup the Express server
const startServer = async () => {
  console.log('Starting Research Paper Summarizer Backend...');
  
  // Try to connect to MongoDB (will gracefully fall back to JSON if unavailable)
  await connectDB();

  app.listen(PORT, () => {
    console.log('\x1b[36m%s\x1b[0m', `🚀 Express Server running on http://localhost:${PORT}`);
    console.log('\x1b[35m%s\x1b[0m', `📝 API Diagnostics available at http://localhost:${PORT}/api/health`);
  });
};

startServer();
