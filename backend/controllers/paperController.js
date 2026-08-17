import axios from 'axios';
import * as pdfParseModule from 'pdf-parse';
import { storage } from '../config/storage.js';
import { generateDynamicMockData } from '../utils/mockGenerator.js';

const pdf = pdfParseModule.default || pdfParseModule;

const cleanJSONString = (raw = '') => {
  let cleaned = String(raw).trim();
  if (cleaned.startsWith('```json')) cleaned = cleaned.substring(7);
  else if (cleaned.startsWith('```')) cleaned = cleaned.substring(3);
  if (cleaned.endsWith('```')) cleaned = cleaned.slice(0, -3);
  return cleaned.trim();
};

const parseJsonResponse = (raw) => {
  try {
    return JSON.parse(cleanJSONString(raw));
  } catch (error) {
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}') + 1;
    if (start >= 0 && end > start) {
      return JSON.parse(cleanJSONString(raw.slice(start, end)));
    }
    throw new Error('Invalid JSON response from AI provider.');
  }
};

const groqRequest = async (systemPrompt, userPrompt, model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile') => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY not configured.');
  }

  const response = await axios.post(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.2,
      response_format: { type: 'json_object' },
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    }
  );

  const content = response?.data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Groq returned no response content.');
  }

  return parseJsonResponse(content);
};

const ensureSafeConcepts = (concepts = []) =>
  concepts
    .filter((concept) => concept && concept.term && concept.explanation)
    .map((concept) => ({
      term: String(concept.term).trim(),
      explanation: String(concept.explanation).trim(),
    }));

const ensureSafeFlashcards = (cards = []) =>
  cards
    .filter((card) => card && card.front && card.back)
    .map((card, index) => ({
      id: card.id || `fc_${index + 1}`,
      front: String(card.front).trim(),
      back: String(card.back).trim(),
      difficulty: String(card.difficulty || 'medium').toLowerCase(),
    }));

const ensureSafeQuiz = (questions = []) =>
  questions
    .filter((item) => item && item.question && Array.isArray(item.options) && item.options.length >= 2)
    .map((item, index) => ({
      id: item.id || `q_${index + 1}`,
      question: String(item.question).trim(),
      options: item.options.slice(0, 4).map((option) => String(option).trim()),
      correct: Number.isInteger(item.correct) ? Number(item.correct) : 0,
      explanation: String(item.explanation || 'This answer is based on the paper analysis.').trim(),
    }));

export const getPapers = async (req, res) => {
  try {
    const papers = await storage.getPapers();
    return res.status(200).json(papers);
  } catch (error) {
    console.error('Error in getPapers:', error);
    return res.status(500).json({ error: 'Failed to retrieve papers library.' });
  }
};

export const getPaperById = async (req, res) => {
  try {
    const paper = await storage.getPaperById(req.params.id);
    if (!paper) {
      return res.status(404).json({ error: 'Research paper not found.' });
    }
    return res.status(200).json(paper);
  } catch (error) {
    console.error('Error in getPaperById:', error);
    return res.status(500).json({ error: 'Failed to retrieve paper details.' });
  }
};

export const uploadPaper = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded. Please upload a valid PDF.' });
    }

    const fileName = req.file.originalname || 'uploaded-paper.pdf';
    const buffer = req.file.buffer || Buffer.from('');

    if (!buffer || buffer.length === 0) {
      return res.status(400).json({ error: 'Uploaded PDF is empty.' });
    }

    console.log(`Processing file: ${fileName} (${buffer.length} bytes)...`);

    let text = '';
    try {
      const pdfData = await pdf(buffer);
      text = (pdfData && pdfData.text ? pdfData.text : '').trim();
    } catch (parseError) {
      console.error('PDF parsing error:', parseError.message);
      text = '';
    }

    if (!text || text.trim().length < 40) {
      console.log('PDF text is empty or too short. Using fallback extraction notice.');
      text = `This uploaded file was named ${fileName}. The PDF text could not be extracted automatically, but the upload was accepted for analysis.`;
    }

    let extractedData = generateDynamicMockData(fileName, text);
    const apiKey = process.env.GROQ_API_KEY;

    if (apiKey) {
      try {
        const textSample = text.substring(0, 12000);
        const systemPrompt = `You are a professional scientific paper parser. Return ONLY valid JSON with this exact shape:
        {
          "title": "paper title",
          "authors": "comma-separated authors or 'Unknown Authors'",
          "summary": "150-250 word summary",
          "keyTerms": ["term1", "term2"],
          "concepts": [{ "term": "term", "explanation": "explanation" }],
          "flashcards": [{ "front": "question", "back": "answer", "difficulty": "easy|medium|hard" }],
          "quizzes": [{ "question": "question", "options": ["A", "B", "C", "D"], "correct": 0, "explanation": "reason" }]
        }`;

        const userPrompt = `Analyze this paper text and return the JSON object.\n---\n${textSample}\n---`;
        const data = await groqRequest(systemPrompt, userPrompt);

        extractedData = {
          title: data.title || fileName.replace(/\.[^/.]+$/, '') || 'Untitled Paper',
          authors: data.authors || 'Unknown Authors',
          summary: data.summary || extractedData.summary,
          keyTerms: Array.isArray(data.keyTerms) ? data.keyTerms : extractedData.keyTerms,
          concepts: ensureSafeConcepts(data.concepts || extractedData.concepts),
          flashcards: ensureSafeFlashcards(data.flashcards || extractedData.flashcards),
          quizzes: ensureSafeQuiz(data.quizzes || extractedData.quizzes),
        };
      } catch (apiError) {
        console.error('Groq analysis failed for upload:', apiError.message);
      }
    }

    const newPaper = await storage.createPaper({
      title: extractedData.title || fileName.replace(/\.[^/.]+$/, '') || 'Untitled Paper',
      authors: extractedData.authors || 'Unknown Authors',
      text,
      summary: extractedData.summary || 'Summary unavailable.',
      keyTerms: extractedData.keyTerms || [],
      concepts: ensureSafeConcepts(extractedData.concepts || []),
      flashcards: ensureSafeFlashcards(extractedData.flashcards || []),
      quizzes: ensureSafeQuiz(extractedData.quizzes || []),
      status: 'processed',
      uploadDate: new Date().toISOString(),
    });

    return res.status(201).json(newPaper);
  } catch (error) {
    console.error('Error in uploadPaper:', error);
    return res.status(500).json({ error: 'An error occurred during paper processing.' });
  }
};

export const generateSummary = async (req, res) => {
  try {
    const paperId = req.params.id || req.body.paperId || req.body.id;
    const paper = await storage.getPaperById(paperId);
    if (!paper) {
      return res.status(404).json({ error: 'Paper not found.' });
    }

    if (paper.summary && !req.body.forceRefresh) {
      return res.status(200).json({ summary: paper.summary });
    }

    const fallback = generateDynamicMockData(paper.title, paper.text || '');
    let summary = fallback.summary;

    if (process.env.GROQ_API_KEY) {
      try {
        const prompt = `Return only valid JSON: { "summary": "..." }\nPaper title: ${paper.title}\nText:\n${(paper.text || '').substring(0, 12000)}`;
        const json = await groqRequest(
          'You are a research summarization assistant. Produce a concise, professional summary in valid JSON only.',
          prompt
        );

        if (json && json.summary) summary = json.summary;
      } catch (error) {
        console.error('Summary generation failed:', error.message);
      }
    }

    await storage.updatePaper(paper.id || paper._id, { summary });
    return res.status(200).json({ summary });
  } catch (error) {
    console.error('Error generating summary:', error);
    return res.status(500).json({ error: 'Could not generate summary.' });
  }
};

export const generateConcepts = async (req, res) => {
  try {
    const paperId = req.params.paperId || req.params.id || req.body.paperId;
    const paper = await storage.getPaperById(paperId);
    if (!paper) {
      return res.status(404).json({ error: 'Paper not found.' });
    }

    if (Array.isArray(paper.concepts) && paper.concepts.length > 0 && !req.body.forceRefresh) {
      return res.status(200).json(paper.concepts);
    }

    let concepts = generateDynamicMockData(paper.title, paper.text || '').concepts;

    if (process.env.GROQ_API_KEY) {
      try {
        const json = await groqRequest(
          'Return only valid JSON: { "concepts": [{ "term": "...", "explanation": "..." }] }',
          `Paper title: ${paper.title}\nText:\n${(paper.text || '').substring(0, 12000)}`
        );
        concepts = ensureSafeConcepts(json.concepts || concepts);
      } catch (error) {
        console.error('Concept generation failed:', error.message);
      }
    }

    await storage.updatePaper(paper.id || paper._id, { concepts });
    return res.status(200).json(concepts);
  } catch (error) {
    console.error('Error generating concepts:', error);
    return res.status(500).json({ error: 'Could not extract concepts.' });
  }
};

export const generateFlashcards = async (req, res) => {
  try {
    const paperId = req.params.id || req.params.paperId || req.body.paperId;
    const paper = await storage.getPaperById(paperId);
    if (!paper) {
      return res.status(404).json({ error: 'Paper not found.' });
    }

    if (Array.isArray(paper.flashcards) && paper.flashcards.length > 0 && !req.body.forceRefresh) {
      return res.status(200).json(paper.flashcards);
    }

    let flashcards = generateDynamicMockData(paper.title, paper.text || '').flashcards;

    if (process.env.GROQ_API_KEY) {
      try {
        const json = await groqRequest(
          'Return only valid JSON: { "flashcards": [{ "front": "question", "back": "answer", "difficulty": "easy|medium|hard" }] }',
          `Paper title: ${paper.title}\nSummary: ${paper.summary}\nText:\n${(paper.text || '').substring(0, 12000)}`
        );
        flashcards = ensureSafeFlashcards(json.flashcards || flashcards);
      } catch (error) {
        console.error('Flashcard generation failed:', error.message);
      }
    }

    await storage.updatePaper(paper.id || paper._id, { flashcards });
    return res.status(200).json(flashcards);
  } catch (error) {
    console.error('Error generating flashcards:', error);
    return res.status(500).json({ error: 'Failed to generate flashcards.' });
  }
};

export const generateQuiz = async (req, res) => {
  try {
    const paperId = req.params.id || req.params.paperId || req.body.paperId;
    const paper = await storage.getPaperById(paperId);
    if (!paper) {
      return res.status(404).json({ error: 'Paper not found.' });
    }

    if (Array.isArray(paper.quizzes) && paper.quizzes.length > 0 && !req.body.forceRefresh) {
      return res.status(200).json(paper.quizzes);
    }

    let quizzes = generateDynamicMockData(paper.title, paper.text || '').quizzes;

    if (process.env.GROQ_API_KEY) {
      try {
        const json = await groqRequest(
          'Return only valid JSON: { "quizzes": [{ "question": "question", "options": ["A","B","C","D"], "correct": 0, "explanation": "reason" }] }',
          `Paper title: ${paper.title}\nSummary: ${paper.summary}\nText:\n${(paper.text || '').substring(0, 12000)}`
        );
        quizzes = ensureSafeQuiz(json.quizzes || quizzes);
      } catch (error) {
        console.error('Quiz generation failed:', error.message);
      }
    }

    await storage.updatePaper(paper.id || paper._id, { quizzes });
    return res.status(200).json(quizzes);
  } catch (error) {
    console.error('Error generating quiz:', error);
    return res.status(500).json({ error: 'Failed to generate quiz questions.' });
  }
};
