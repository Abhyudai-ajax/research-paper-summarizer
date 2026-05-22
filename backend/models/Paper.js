import mongoose from 'mongoose';

const paperSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  authors: {
    type: String,
    default: 'Unknown',
  },
  uploadDate: {
    type: Date,
    default: Date.now,
  },
  text: {
    type: String,
    required: true,
  },
  summary: {
    type: String,
    default: '',
  },
  keyTerms: {
    type: [String],
    default: [],
  },
  concepts: [
    {
      term: { type: String, required: true },
      explanation: { type: String, required: true }
    }
  ],
  flashcards: [
    {
      id: { type: String },
      front: { type: String, required: true },
      back: { type: String, required: true },
      difficulty: { type: String, default: 'medium' }
    }
  ],
  quizzes: [
    {
      id: { type: String },
      question: { type: String, required: true },
      options: { type: [String], required: true },
      correct: { type: Number, required: true }, // Index of the correct option
      explanation: { type: String, default: '' }
    }
  ],
  status: {
    type: String,
    enum: ['processing', 'processed', 'error'],
    default: 'processed'
  }
});

const Paper = mongoose.models.Paper || mongoose.model('Paper', paperSchema);

export default Paper;
