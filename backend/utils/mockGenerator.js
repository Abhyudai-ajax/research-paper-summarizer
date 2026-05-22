// Dynamic Mock AI Generator for Research Paper Summarizer
// Used as a high-quality fallback when no Groq API Key is configured

export const generateDynamicMockData = (fileName, text) => {
  const title = fileName.replace(/\.[^/.]+$/, "").replace(/_/g, " ").replace(/-/g, " ");
  
  // Clean up text
  const cleanText = text.replace(/\s+/g, ' ').trim();
  
  // Try to find authors by looking at the first 300 characters
  const startSegment = cleanText.substring(0, 300);
  let authors = 'Unknown Authors';
  const authorMatch = startSegment.match(/(?:by|Authors:)\s+([A-Za-z\s,\.]+)(?:\n|\b)/i);
  if (authorMatch && authorMatch[1]) {
    authors = authorMatch[1].trim();
  } else if (cleanText.includes("Vaswani") || cleanText.includes("Attention Is All You Need")) {
    authors = "Vaswani et al. (2017)";
  } else {
    // Just grab a generic name or list of names
    authors = "Researcher et al.";
  }

  // Generate Key Terms from text search
  const termsPool = [
    { term: 'deep learning', explanation: 'A subset of machine learning based on artificial neural networks with multiple layers.' },
    { term: 'neural networks', explanation: 'Computational models inspired by the human brain\'s biological network of neurons.' },
    { term: 'transformer', explanation: 'A novel neural network architecture relying entirely on self-attention mechanisms.' },
    { term: 'attention mechanism', explanation: 'A technique that mimics cognitive attention, letting models focus on specific parts of inputs.' },
    { term: 'natural language processing', explanation: 'A branch of AI dealing with the interaction between computers and human languages.' },
    { term: 'sequence modeling', explanation: 'Task of predicting or generating sequences of data, such as sentences, audio, or time-series.' },
    { term: 'positional encoding', explanation: 'A method to inject token order information into transformer models.' },
    { term: 'gradient descent', explanation: 'Optimization algorithm used to minimize the loss function during model training.' },
  ];

  // Scan text to find terms present in paper
  const matchedTerms = termsPool.filter(item => 
    cleanText.toLowerCase().includes(item.term.toLowerCase())
  );

  const selectedTerms = matchedTerms.length >= 3 
    ? matchedTerms.slice(0, 5) 
    : termsPool.slice(0, 4);

  const keyTerms = selectedTerms.map(item => item.term);
  const concepts = selectedTerms;

  // Build a summary using text blocks
  let summary = `This paper, titled "${title}", covers advanced topics in machine learning and data representation. `;
  if (cleanText.length > 500) {
    // Find some sentences that sound like conclusions or abstracts
    const sentences = cleanText.match(/[^.!?]+[.!?]+/g) || [];
    const importantSentences = sentences.filter(s => 
      s.toLowerCase().includes("introduce") || 
      s.toLowerCase().includes("propose") || 
      s.toLowerCase().includes("result") || 
      s.toLowerCase().includes("method") ||
      s.toLowerCase().includes("show that") ||
      s.toLowerCase().includes("performance")
    );
    if (importantSentences.length > 2) {
      summary += importantSentences.slice(0, 3).join(" ").trim();
    } else {
      summary += cleanText.substring(200, 500).trim() + "...";
    }
  } else {
    summary += "It introduces key concepts, architectures, and quantitative evaluations. The methodology focuses on optimizing computation pipelines and improving state-of-the-art results.";
  }

  // Ensure summary is of good length
  if (summary.length < 150) {
    summary += " The authors demonstrate that their approach yields superior results compared to baseline configurations, while drastically reducing processing overhead and training times.";
  }

  // Build Flashcards
  const flashcards = selectedTerms.map((item, index) => {
    return {
      id: `fc_${index + 1}`,
      front: `What is the definition of "${item.term}" in the context of this paper?`,
      back: item.explanation,
      difficulty: index % 2 === 0 ? 'medium' : 'hard'
    };
  });

  // Build Quiz
  const quizzes = selectedTerms.slice(0, 3).map((item, index) => {
    const wrongOptions = termsPool
      .filter(p => p.term !== item.term)
      .map(p => p.explanation)
      .sort(() => 0.5 - Math.random())
      .slice(0, 3);
    
    const options = [item.explanation, ...wrongOptions].sort(() => 0.5 - Math.random());
    const correctIndex = options.indexOf(item.explanation);

    return {
      id: `q_${index + 1}`,
      question: `Which of the following best defines the term "${item.term}"?`,
      options: options,
      correct: correctIndex,
      explanation: `Correct! "${item.term}" is defined as: ${item.explanation}`
    };
  });

  return {
    title,
    authors,
    summary,
    keyTerms,
    concepts,
    flashcards,
    quizzes
  };
};
