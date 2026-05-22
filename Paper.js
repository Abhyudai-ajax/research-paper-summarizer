const mongoose = require('mongoose');

const ConceptSchema = new mongoose.Schema({
  name: { type: String, required: true },
  explanation: { type: String, default: '' },
});

const FlashcardSchema = new mongoose.Schema({
  question: { type: String, required: true },
  answer: { type: String, required: true },
});

const QuizSchema = new mongoose.Schema({
  question: { type: String, required: true },
  options: [{ type: String }],
  correctAnswer: { type: Number, required: true }, // index of correct option
  explanation: { type: String, default: '' },
});

const PaperSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    author: { type: String, default: 'Unknown Author' },
    date: { type: String, default: () => new Date().toISOString().split('T')[0] },
    status: {
      type: String,
      enum: ['processing', 'ready', 'error'],
      default: 'processing',
    },
    rawText: { type: String, default: '' },   // extracted PDF text
    summary: { type: String, default: '' },
    concepts: [ConceptSchema],
    flashcards: [FlashcardSchema],
    quizzes: [QuizSchema],
    pageCount: { type: Number, default: 0 },
    wordCount: { type: Number, default: 0 },
    errorMessage: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Paper', PaperSchema);