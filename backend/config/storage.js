import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import Paper from '../models/Paper.js';
import { getDBStatus } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'papers.json');

// Initialize local JSON storage directories and file if not present
const initJSONStorage = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      await fs.access(DATA_FILE);
    } catch {
      await fs.writeFile(DATA_FILE, JSON.stringify([], null, 2));
    }
  } catch (error) {
    console.error('Failed to initialize JSON database:', error);
  }
};

// Local JSON Database Helper
const readJSONFile = async () => {
  await initJSONStorage();
  try {
    const content = await fs.readFile(DATA_FILE, 'utf-8');
    return JSON.parse(content || '[]');
  } catch {
    return [];
  }
};

const writeJSONFile = async (data) => {
  await initJSONStorage();
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
};

export const storage = {
  getPapers: async () => {
    if (getDBStatus()) {
      try {
        // Exclude full text and large arrays for the list view
        return await Paper.find({}, { text: 0, flashcards: 0, quizzes: 0 }).sort({ uploadDate: -1 });
      } catch (err) {
        console.error('Error fetching from MongoDB, falling back to JSON:', err.message);
      }
    }

    const papers = await readJSONFile();
    // Return papers sorted by date descending, excluding heavy properties
    return papers
      .map(({ text, flashcards, quizzes, ...rest }) => rest)
      .sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate));
  },

  getPaperById: async (id) => {
    if (getDBStatus()) {
      try {
        return await Paper.findById(id);
      } catch (err) {
        console.error(`Error fetching paper ${id} from MongoDB, trying JSON fallback:`, err.message);
      }
    }

    const papers = await readJSONFile();
    const paper = papers.find(p => p.id === id || p._id === id);
    return paper || null;
  },

  createPaper: async (paperData) => {
    if (getDBStatus()) {
      try {
        const paper = new Paper(paperData);
        return await paper.save();
      } catch (err) {
        console.error('Error saving to MongoDB, writing to JSON:', err.message);
      }
    }

    const papers = await readJSONFile();
    const newPaper = {
      _id: Date.now().toString(),
      id: Date.now().toString(),
      uploadDate: new Date().toISOString(),
      summary: '',
      keyTerms: [],
      concepts: [],
      flashcards: [],
      quizzes: [],
      status: 'processed',
      ...paperData
    };

    papers.push(newPaper);
    await writeJSONFile(papers);
    return newPaper;
  },

  updatePaper: async (id, updatedFields) => {
    if (getDBStatus()) {
      try {
        return await Paper.findByIdAndUpdate(id, updatedFields, { new: true });
      } catch (err) {
        console.error(`Error updating paper ${id} in MongoDB, updating JSON:`, err.message);
      }
    }

    const papers = await readJSONFile();
    const index = papers.findIndex(p => p.id === id || p._id === id);
    
    if (index === -1) {
      throw new Error(`Paper with ID ${id} not found.`);
    }

    const updatedPaper = {
      ...papers[index],
      ...updatedFields
    };

    papers[index] = updatedPaper;
    await writeJSONFile(papers);
    return updatedPaper;
  }
};
