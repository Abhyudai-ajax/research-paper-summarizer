const axios = require('axios');

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'llama3-8b-8192'; // fast & free on Groq

/**
 * Core helper — send a prompt to Groq and return the response text.
 */
async function callGroq(systemPrompt, userPrompt, maxTokens = 1500) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === 'your_groq_key_here') {
    throw new Error('GROQ_API_KEY is not set in .env');
  }

  const response = await axios.post(
    GROQ_API_URL,
    {
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: maxTokens,
      temperature: 0.7,
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    }
  );

  return response.data.choices[0].message.content.trim();
}

// ─── Safe JSON parser ─────────────────────────────────────────
function safeParseJSON(raw) {
  const cleaned = raw.replace(/```json|```/g, '').trim();
  return JSON.parse(cleaned);
}

// ─── Summarize ────────────────────────────────────────────────
async function generateSummary(text) {
  const truncated = text.slice(0, 6000); // stay within context limits
  const system =
    'You are an expert academic summarizer. Return a concise, clear summary (3-5 sentences).';
  const user = `Summarize the following research paper text:\n\n${truncated}`;
  return callGroq(system, user, 500);
}

// ─── Concepts ─────────────────────────────────────────────────
async function generateConcepts(text) {
  const truncated = text.slice(0, 6000);
  const system =
    'You are an academic concept extractor. Return ONLY valid JSON — no markdown, no extra text.';
  const user = `Extract 5-8 key concepts from this research paper. 
Return a JSON array like:
[{"name":"Concept Name","explanation":"One sentence explanation."}]

Text:
${truncated}`;

  const raw = await callGroq(system, user, 800);
  try {
    return safeParseJSON(raw);
  } catch {
    // Fallback: return a single generic concept
    return [{ name: 'Key Concept', explanation: 'Could not parse concepts from API response.' }];
  }
}

// ─── Flashcards ───────────────────────────────────────────────
async function generateFlashcards(summary, concepts) {
  const conceptNames = concepts.map((c) => c.name).join(', ');
  const system =
    'You are a study card generator. Return ONLY valid JSON — no markdown, no extra text.';
  const user = `Create 5 flashcards based on this summary and key concepts.
Summary: ${summary}
Key Concepts: ${conceptNames}

Return a JSON array like:
[{"question":"What is X?","answer":"X is ..."}]`;

  const raw = await callGroq(system, user, 800);
  try {
    return safeParseJSON(raw);
  } catch {
    return [{ question: 'What is the main topic?', answer: summary.slice(0, 200) }];
  }
}

// ─── Quiz ─────────────────────────────────────────────────────
async function generateQuiz(summary, concepts) {
  const conceptNames = concepts.map((c) => c.name).join(', ');
  const system =
    'You are a quiz generator for academic content. Return ONLY valid JSON — no markdown, no extra text.';
  const user = `Create 4 multiple-choice quiz questions from this content.
Summary: ${summary}
Concepts: ${conceptNames}

Return a JSON array like:
[{
  "question": "Question text?",
  "options": ["Option A","Option B","Option C","Option D"],
  "correctAnswer": 0,
  "explanation": "Why this is correct."
}]
correctAnswer is the 0-based index of the correct option.`;

  const raw = await callGroq(system, user, 1000);
  try {
    return safeParseJSON(raw);
  } catch {
    return [
      {
        question: 'What is the main contribution of this paper?',
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correctAnswer: 0,
        explanation: 'Refer to the summary for details.',
      },
    ];
  }
}

module.exports = { generateSummary, generateConcepts, generateFlashcards, generateQuiz };