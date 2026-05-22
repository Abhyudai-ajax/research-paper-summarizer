//import pdf from 'pdf-parse';
import axios from 'axios';
import { storage } from '../config/storage.js';
import { generateDynamicMockData } from '../utils/mockGenerator.js';

// Clean markdown codes from JSON string if the model returns them
const cleanJSONString = (raw) => {
  let cleaned = raw.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.substring(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.substring(3);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.substring(0, cleaned.length - 3);
  }
  return cleaned.trim();
};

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

    const fileName = req.file.originalname;
    console.log(`Processing file: ${fileName} (${req.file.size} bytes)...`);

    // 1. Extract Text from PDF Buffer
    let text = '';
    try {
      const pdfData = await pdf(req.file.buffer);
      text = pdfData.text;
    } catch (parseError) {
      console.error('PDF parsing error:', parseError);
      return res.status(400).json({
        error: 'Failed to parse PDF text. Please check if the file is secure or corrupted.'
      });
    }

    if (!text || text.trim().length < 50) {
      console.log('PDF text is empty or too short. Using fallback extraction method.');
      text = `Extracted Text from file: ${fileName}. Content was unreadable via pdf-parse, but file was successfully uploaded.`;
    }

    const apiKey = process.env.GROQ_API_KEY;
    const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

    let extractedData = null;

    if (!apiKey) {
      console.log('\x1b[33m%s\x1b[0m', '⚠️  Groq API Key not found. Generating rich dynamic metadata locally...');
      extractedData = generateDynamicMockData(fileName, text);
    } else {
      console.log(`Calling Groq API (${model}) for analysis...`);
      try {
        // Limit the character set passed to avoid model token limits (approx 12,000 characters)
        const textSample = text.substring(0, 12000);

        const systemPrompt = `You are a professional AI scientific research paper parser. You must analyze the text of the research paper and output a complete JSON object containing metadata, a summary, key terms, concepts, educational study flashcards, and a multiple-choice quiz.
        
        You must output EXACTLY a valid JSON object with the following structure:
        {
          "title": "Clean, official title of the paper",
          "authors": "Comma-separated list of authors, or Vaswani et al. if not clear",
          "summary": "A cohesive, professional 150-250 word summary of the paper's key goals, proposed model/architecture/methodology, key results, and significance.",
          "keyTerms": ["list", "of", "4-6", "core", "technical", "keywords"],
          "concepts": [
            {
              "term": "Technical term (e.g. self-attention)",
              "explanation": "A clear, concise 1-2 sentence explanation of what this means in the context of the paper."
            }
          ],
          "flashcards": [
            {
              "front": "A direct, clear question about a key concept, equation, or result.",
              "back": "A concise, informative answer to the question.",
              "difficulty": "easy" or "medium" or "hard"
            }
          ],
          "quizzes": [
            {
              "question": "A conceptual multiple-choice question testing understanding of the paper's findings/methodology.",
              "options": ["Option A", "Option B", "Option C", "Option D"],
              "correct": 0, // Integer (0 to 3) representing the index of the correct option
              "explanation": "A clear 1-2 sentence explanation of why this option is correct."
            }
          ]
        }

        Follow these guidelines strictly:
        - Generate exactly 4 to 6 key concepts.
        - Generate exactly 4 to 6 flashcards.
        - Generate exactly 3 to 5 quiz questions with unique choices.
        - Make sure choices in quizzes are distinct and clear.
        - Output MUST be valid JSON only. Do not add markdown explanation outside the JSON.`;

        const userPrompt = `Here is the extracted text sample from the research paper "${fileName}":
        ---
        ${textSample}
        ---
        Analyze the text and return the requested JSON object.`;

        const response = await axios.post(
          'https://api.groq.com/openai/v1/chat/completions',
          {
            model: model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            temperature: 0.2,
            response_format: { type: 'json_object' }
          },
          {
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Content-Type': 'application/json'
            },
            timeout: 25000 // 25s timeout
          }
        );

        const rawContent = response.data.choices[0].message.content;
        const cleanedContent = cleanJSONString(rawContent);
        extractedData = JSON.parse(cleanedContent);
        console.log('✅ Successfully extracted structured paper data from Groq API.');

      } catch (apiError) {
        console.error('Groq API call failure:', apiError.message);
        console.log('\x1b[33m%s\x1b[0m', '⚠️  Falling back to dynamic local mock generator due to API error.');
        extractedData = generateDynamicMockData(fileName, text);
      }
    }

    // Save paper to storage
    const newPaper = await storage.createPaper({
      title: extractedData.title || fileName.replace('.pdf', ''),
      authors: extractedData.authors || 'Unknown Authors',
      text: text,
      summary: extractedData.summary || 'Summary unavailable.',
      keyTerms: extractedData.keyTerms || [],
      concepts: extractedData.concepts || [],
      flashcards: extractedData.flashcards || [],
      quizzes: extractedData.quizzes || [],
      status: 'processed'
    });

    return res.status(201).json(newPaper);
  } catch (error) {
    console.error('Error in uploadPaper:', error);
    return res.status(500).json({ error: 'An error occurred during paper processing.' });
  }
};

export const generateFlashcards = async (req, res) => {
  try {
    const paper = await storage.getPaperById(req.params.id);
    if (!paper) {
      return res.status(404).json({ error: 'Paper not found.' });
    }

    // If flashcards already exist, return them
    if (paper.flashcards && paper.flashcards.length > 0) {
      return res.status(200).json(paper.flashcards);
    }

    // Otherwise, generate them dynamically using Groq or Fallback
    const apiKey = process.env.GROQ_API_KEY;
    let flashcards = [];

    if (!apiKey) {
      const mock = generateDynamicMockData(paper.title, paper.text);
      flashcards = mock.flashcards;
    } else {
      try {
        console.log('Generating flashcards via Groq API...');
        const systemPrompt = `You are a helpful educational assistant. Based on the paper abstract and text snippet, output exactly a JSON object containing an array of study flashcards:
        {
          "flashcards": [
            { "front": "Question...", "back": "Answer...", "difficulty": "medium" }
          ]
        }`;

        const userPrompt = `Paper: ${paper.title}\nSummary: ${paper.summary}\nText Snippet:\n${paper.text.substring(0, 6000)}`;

        const response = await axios.post(
          'https://api.groq.com/openai/v1/chat/completions',
          {
            model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            response_format: { type: 'json_object' }
          },
          {
            headers: { 'Authorization': `Bearer ${apiKey}` },
            timeout: 20000
          }
        );

        const parsed = JSON.parse(cleanJSONString(response.data.choices[0].message.content));
        flashcards = parsed.flashcards || [];
      } catch (err) {
        console.error('Failed to generate flashcards via Groq:', err.message);
        const mock = generateDynamicMockData(paper.title, paper.text);
        flashcards = mock.flashcards;
      }
    }

    // Save generated cards to database
    await storage.updatePaper(paper.id || paper._id, { flashcards });
    return res.status(200).json(flashcards);
  } catch (error) {
    console.error('Error generating flashcards:', error);
    return res.status(500).json({ error: 'Failed to generate flashcards.' });
  }
};

export const generateQuiz = async (req, res) => {
  try {
    const paper = await storage.getPaperById(req.params.id);
    if (!paper) {
      return res.status(404).json({ error: 'Paper not found.' });
    }

    // If quiz questions already exist, return them
    if (paper.quizzes && paper.quizzes.length > 0) {
      return res.status(200).json(paper.quizzes);
    }

    // Otherwise, generate them dynamically using Groq or Fallback
    const apiKey = process.env.GROQ_API_KEY;
    let quizzes = [];

    if (!apiKey) {
      const mock = generateDynamicMockData(paper.title, paper.text);
      quizzes = mock.quizzes;
    } else {
      try {
        console.log('Generating quiz via Groq API...');
        const systemPrompt = `You are a helpful educational assistant. Based on the paper, output exactly a JSON object containing an array of multiple-choice quiz questions:
        {
          "quizzes": [
            {
              "question": "Question...",
              "options": ["A", "B", "C", "D"],
              "correct": 0,
              "explanation": "Explanation..."
            }
          ]
        }`;

        const userPrompt = `Paper: ${paper.title}\nSummary: ${paper.summary}\nText Snippet:\n${paper.text.substring(0, 6000)}`;

        const response = await axios.post(
          'https://api.groq.com/openai/v1/chat/completions',
          {
            model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            response_format: { type: 'json_object' }
          },
          {
            headers: { 'Authorization': `Bearer ${apiKey}` },
            timeout: 20000
          }
        );

        const parsed = JSON.parse(cleanJSONString(response.data.choices[0].message.content));
        quizzes = parsed.quizzes || [];
      } catch (err) {
        console.error('Failed to generate quiz via Groq:', err.message);
        const mock = generateDynamicMockData(paper.title, paper.text);
        quizzes = mock.quizzes;
      }
    }

    // Save generated quizzes to database
    await storage.updatePaper(paper.id || paper._id, { quizzes });
    return res.status(200).json(quizzes);
  } catch (error) {
    console.error('Error generating quiz:', error);
    return res.status(500).json({ error: 'Failed to generate quiz questions.' });
  }
};
