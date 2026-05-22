import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const ResearchPaperSummarizer = () => {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [papers, setPapers] = useState([]);
  const [selectedPaper, setSelectedPaper] = useState(null);
  const [flashcards, setFlashcards] = useState([]);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentTab, setCurrentTab] = useState('summary');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeExplanation, setActiveExplanation] = useState(null);
  const fileInputRef = useRef(null);

  // Fetch papers library on mount
  useEffect(() => {
    fetchPapers();
  }, []);

  const fetchPapers = async () => {
    try {
      const response = await axios.get('/api/papers');
      setPapers(response.data);
    } catch (error) {
      console.error('Error fetching papers library:', error);
    }
  };

  const handleSelectPaper = async (paper) => {
    try {
      setIsProcessing(true);
      const paperId = paper._id || paper.id;
      const response = await axios.get(`/api/papers/${paperId}`);
      const fullPaper = response.data;
      
      setSelectedPaper(fullPaper);
      setFlashcards(fullPaper.flashcards || []);
      setQuizQuestions(fullPaper.quizzes || []);
      setCurrentPage('reader');
      setCurrentTab('summary');
    } catch (error) {
      console.error('Error loading paper details:', error);
      alert('Failed to load paper details. Make sure the backend is running.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePDFUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      alert('Only PDF documents are supported.');
      return;
    }

    const formData = new FormData();
    formData.append('pdf', file);

    try {
      setIsProcessing(true);
      setUploadProgress(10); // Initial progress

      const response = await axios.post('/api/papers/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          // Scale upload progress from 10% to 90% during processing
          setUploadProgress(Math.min(10 + Math.round(percentCompleted * 0.8), 90));
        }
      });

      setUploadProgress(100);
      const newPaper = response.data;
      
      // Update library and select the uploaded paper
      setPapers(prev => [newPaper, ...prev]);
      setSelectedPaper(newPaper);
      setFlashcards(newPaper.flashcards || []);
      setQuizQuestions(newPaper.quizzes || []);
      
      setCurrentPage('reader');
      setCurrentTab('summary');
      
      // Reset progress indicator after a short delay
      setTimeout(() => {
        setUploadProgress(0);
        setIsProcessing(false);
      }, 600);

    } catch (error) {
      console.error('PDF Upload & processing failed:', error);
      alert(error.response?.data?.error || 'Failed to upload and analyze research paper.');
      setUploadProgress(0);
      setIsProcessing(false);
    }
  };

  const generateFlashcards = async () => {
    if (!selectedPaper) return;
    try {
      setIsProcessing(true);
      const paperId = selectedPaper._id || selectedPaper.id;
      const response = await axios.post(`/api/papers/${paperId}/flashcards`);
      const generatedCards = response.data;
      
      setFlashcards(generatedCards);
      setSelectedPaper(prev => ({
        ...prev,
        flashcards: generatedCards
      }));
    } catch (error) {
      console.error('Error generating flashcards:', error);
      alert('Failed to generate study flashcards.');
    } finally {
      setIsProcessing(false);
    }
  };

  const generateQuiz = async () => {
    if (!selectedPaper) return;
    try {
      setIsProcessing(true);
      const paperId = selectedPaper._id || selectedPaper.id;
      const response = await axios.post(`/api/papers/${paperId}/quiz`);
      const generatedQuiz = response.data;
      
      setQuizQuestions(generatedQuiz);
      setSelectedPaper(prev => ({
        ...prev,
        quizzes: generatedQuiz
      }));
    } catch (error) {
      console.error('Error generating quiz questions:', error);
      alert('Failed to generate multiple choice quiz.');
    } finally {
      setIsProcessing(false);
    }
  };

  const explainConcept = (conceptName) => {
    // Attempt to lookup concept explanation dynamically from the paper data
    const foundConcept = selectedPaper?.concepts?.find(
      c => c.term.toLowerCase() === conceptName.toLowerCase()
    );

    const explanationText = foundConcept 
      ? foundConcept.explanation 
      : `No dedicated explanation was returned for "${conceptName}", but it remains a core pillar of the research methodology detailed in this paper.`;

    setActiveExplanation({
      term: conceptName,
      explanation: explanationText
    });
  };

  // Compile Dynamic Concept nodes for graph visualization
  const currentNodes = selectedPaper?.concepts?.length > 0
    ? selectedPaper.concepts.map((concept, index) => ({
        id: concept.term.toLowerCase(),
        label: concept.term,
        color: ['#3B82F6', '#06B6D4', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B'][index % 6]
      }))
    : [
        { id: 'transformer', label: 'Transformer', color: '#3B82F6' },
        { id: 'attention', label: 'Attention', color: '#06B6D4' },
        { id: 'embedding', label: 'Embedding', color: '#8B5CF6' },
        { id: 'softmax', label: 'Softmax', color: '#EC4899' },
        { id: 'nlp', label: 'NLP', color: '#10B981' }
      ];

  // Compile statistics for charts
  const statsChartData = [
    { name: 'Papers', count: papers.length },
    { name: 'Summaries', count: papers.filter(p => p.summary).length },
    { name: 'Flashcards', count: papers.reduce((acc, p) => acc + (p.flashcards?.length || 0), 0) },
    { name: 'Quizzes', count: papers.reduce((acc, p) => acc + (p.quizzes?.length || 0), 0) }
  ];

  // Dashboard view
  const DashboardView = () => (
    <div className="space-y-8">
      {/* Dynamic Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'Papers Library', value: papers.length, icon: '📄', color: 'from-blue-500 to-indigo-600' },
          { label: 'AI Summaries', value: papers.filter(p => p.summary).length, icon: '📝', color: 'from-purple-500 to-pink-600' },
          { label: 'Study Cards', value: papers.reduce((acc, p) => acc + (p.flashcards?.length || 0), 0), icon: '🎓', color: 'from-emerald-400 to-teal-600' },
          { label: 'Quizzes Generated', value: papers.reduce((acc, p) => acc + (p.quizzes?.length || 0), 0), icon: '✅', color: 'from-orange-400 to-amber-600' },
        ].map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500 font-medium">{stat.label}</div>
              <div className="text-3xl font-extrabold text-gray-800 mt-1">{stat.value}</div>
            </div>
            <div className={`text-3xl p-3 bg-gradient-to-br ${stat.color} text-white rounded-xl shadow-inner`}>
              {stat.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Upload section */}
      <div className="bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-10 rounded-2xl border-2 border-dashed border-indigo-200 relative overflow-hidden shadow-sm">
        <div className="absolute top-0 right-0 p-8 text-8xl opacity-10 select-none">📚</div>
        <div className="text-center relative z-10">
          <div className="text-6xl mb-4 animate-bounce">📂</div>
          <h2 className="text-3xl font-extrabold text-gray-800 mb-2">Upload a Research Paper</h2>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">Upload a PDF format paper. Our AI parser will extract text, outline summaries, map key concepts, and set up educational study material instantly.</p>
          
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-10 py-3.5 rounded-xl font-bold text-lg hover:shadow-lg active:scale-95 transition-all disabled:opacity-50"
          >
            {isProcessing ? 'Analyzing Document...' : 'Choose PDF File'}
          </button>
          
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            onChange={handlePDFUpload}
            className="hidden"
          />

          {uploadProgress > 0 && (
            <div className="mt-8 max-w-md mx-auto">
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden shadow-inner">
                <div
                  className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-sm font-semibold text-indigo-700 mt-2">{uploadProgress}% processed • Extracting AI summary</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent papers & Analytics side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Library Card list */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-2xl font-extrabold text-gray-800 flex items-center gap-2">
            <span>📚</span> Recent Papers Library
          </h2>
          {papers.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-xl border border-gray-150 text-gray-500 shadow-sm">
              <div className="text-5xl mb-2">📥</div>
              <p className="font-semibold text-lg">No papers in your library yet.</p>
              <p className="text-sm mt-1 text-gray-400">Upload your first scientific paper to get started!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {papers.map((paper) => (
                <div
                  key={paper._id || paper.id}
                  onClick={() => handleSelectPaper(paper)}
                  className="bg-white p-5 rounded-xl border border-gray-150 hover:border-indigo-400 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <h3 className="font-extrabold text-gray-850 truncate text-lg group-hover:text-indigo-600">{paper.title}</h3>
                    <p className="text-sm text-gray-500 font-medium mt-1 truncate">✏️ {paper.authors}</p>
                    <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                      <span>📅</span> {new Date(paper.uploadDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-gray-50 pt-3">
                    <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold">
                      ✓ AI Analyzed
                    </span>
                    <span className="text-indigo-600 font-bold text-xs hover:underline flex items-center gap-0.5">
                      Open Reader →
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Analytics charts */}
        <div className="bg-white p-6 rounded-xl border border-gray-150 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <span>📊</span> System Analytics
            </h2>
            <div className="h-60 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statsChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#666' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#666' }} allowDecimals={false} />
                  <Tooltip cursor={{ fill: '#f5f7ff' }} />
                  <Bar dataKey="count" fill="url(#colorBarGrad)" radius={[4, 4, 0, 0]} />
                  <defs>
                    <linearGradient id="colorBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.5}/>
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 text-xs text-indigo-800 font-medium mt-6">
            📈 The dashboard reports a birds-eye overview of parsed papers. Complete concept connections and quizzes can be visualised in the Reader mode!
          </div>
        </div>
      </div>
    </div>
  );

  // Paper reader view
  const ReaderView = () => (
    <div className="space-y-6">
      <button
        onClick={() => setCurrentPage('dashboard')}
        className="bg-white hover:bg-gray-50 border border-gray-200 text-indigo-650 px-4 py-2 rounded-xl font-bold flex items-center gap-2 shadow-sm transition-all active:scale-95"
      >
        ← Back to Dashboard Library
      </button>

      <div className="bg-white rounded-xl p-8 border border-gray-200 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-6 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 leading-tight">{selectedPaper?.title}</h1>
            <p className="text-gray-500 font-semibold text-md mt-2 flex items-center gap-2">
              <span>✏️ Authors:</span> {selectedPaper?.authors}
            </p>
          </div>
          <span className="bg-green-100 text-green-800 px-4 py-1.5 rounded-full text-xs font-bold self-start md:self-center shadow-inner">
            ✓ Status: Processed
          </span>
        </div>

        {/* Tabs navigation */}
        <div className="flex flex-wrap gap-2 border-b border-gray-200 mb-6">
          {[
            { id: 'summary', label: '📝 Summary' },
            { id: 'concepts', label: '🧠 Knowledge Graph' },
            { id: 'flashcards', label: '🎓 Study Flashcards' },
            { id: 'quiz', label: '✅ Quiz Assessment' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setCurrentTab(tab.id)}
              className={`px-5 py-3 font-bold rounded-t-xl transition-all border-b-2 text-sm ${
                currentTab === tab.id
                  ? 'text-indigo-600 border-indigo-600 bg-indigo-50/50'
                  : 'text-gray-500 border-transparent hover:text-gray-800 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Summary Tab */}
        {currentTab === 'summary' && (
          <div className="space-y-6 animate-fade-in">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-indigo-100 shadow-sm">
              <h2 className="font-extrabold text-xl text-indigo-900 mb-3 flex items-center gap-2">
                <span>📝</span> AI Summary & Abstract Outline
              </h2>
              <p className="text-gray-700 leading-relaxed text-md font-medium whitespace-pre-wrap">{selectedPaper?.summary}</p>
            </div>

            <div>
              <h3 className="font-extrabold text-lg text-gray-800 mb-3 flex items-center gap-1.5">
                <span>💡</span> Key Concepts Dictionary
              </h3>
              <p className="text-gray-500 text-xs mb-4">Click any tag below to inspect its detailed definition, explanation, and relevance to the paper.</p>
              <div className="flex flex-wrap gap-3">
                {selectedPaper?.keyTerms?.map((term) => (
                  <button
                    key={term}
                    onClick={() => explainConcept(term)}
                    className="bg-purple-50 hover:bg-purple-100 text-purple-700 px-4 py-2 rounded-xl text-sm font-bold border border-purple-200 transition-all hover:scale-105 active:scale-95 flex items-center gap-1 shadow-sm"
                  >
                    {term} ℹ️
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Concepts Tab */}
        {currentTab === 'concepts' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-gray-800">Knowledge Graph Visualization</h2>
                <p className="text-gray-500 text-xs mt-0.5">Below is a dynamic nodes map outlining core conceptual pillars extracted from this paper.</p>
              </div>
              <span className="text-xs font-bold text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
                Interactive Graph
              </span>
            </div>
            
            <div className="bg-gradient-to-br from-indigo-50/50 via-slate-50 to-purple-50/50 p-10 rounded-2xl border border-gray-150 min-h-96 flex flex-col justify-between shadow-inner">
              <div className="flex flex-wrap gap-5 justify-center items-center my-auto">
                {currentNodes.map((node, i) => (
                  <button
                    key={node.id}
                    onClick={() => explainConcept(node.label)}
                    className="px-6 py-3 rounded-full font-bold text-white shadow-md transition-transform hover:scale-115 active:scale-95 flex items-center gap-2 hover:shadow-lg border border-white/20"
                    style={{ backgroundColor: node.color }}
                  >
                    <span>💡</span>
                    {node.label}
                  </button>
                ))}
              </div>
              
              <div className="text-center text-gray-500 text-xs border-t border-slate-100 pt-4 mt-8">
                ℹ️ Click any concept bubble to trigger the concept visualizer explanation drawer.
              </div>
            </div>
          </div>
        )}

        {/* Flashcards Tab */}
        {currentTab === 'flashcards' && (
          <div className="space-y-4 animate-fade-in">
            {flashcards.length === 0 ? (
              <div className="bg-slate-50 rounded-xl p-12 text-center border border-slate-150">
                <div className="text-5xl mb-3">🎓</div>
                <h3 className="text-lg font-bold text-gray-800">No Flashcards Generated</h3>
                <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto mb-6">Create high-quality revision study guides and question-answer pairs tailored specifically for this paper.</p>
                <button
                  onClick={() => generateFlashcards()}
                  disabled={isProcessing}
                  className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-3 rounded-xl font-bold hover:shadow-lg active:scale-95 transition-all disabled:opacity-50"
                >
                  {isProcessing ? 'Generating Cards...' : 'Generate Flashcards from Paper'}
                </button>
              </div>
            ) : (
              <FlashcardStudyMode flashcards={flashcards} />
            )}
          </div>
        )}

        {/* Quiz Tab */}
        {currentTab === 'quiz' && (
          <div className="space-y-4 animate-fade-in">
            {quizQuestions.length === 0 ? (
              <div className="bg-slate-50 rounded-xl p-12 text-center border border-slate-150">
                <div className="text-5xl mb-3">✅</div>
                <h3 className="text-lg font-bold text-gray-800">Assess Your Understanding</h3>
                <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto mb-6">Test your memory and grasp of this research paper using dynamic, AI-generated multiple choice questions.</p>
                <button
                  onClick={() => generateQuiz()}
                  disabled={isProcessing}
                  className="bg-gradient-to-r from-emerald-600 to-teal-605 text-white px-8 py-3 rounded-xl font-bold hover:shadow-lg active:scale-95 transition-all disabled:opacity-50"
                >
                  {isProcessing ? 'Creating Quiz...' : 'Generate Quiz Questions'}
                </button>
              </div>
            ) : (
              <QuizMode questions={quizQuestions} />
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/20 to-purple-50/30">
      {/* Premium Header */}
      <header className="bg-white border-b border-gray-150 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-4xl bg-indigo-50 p-1.5 rounded-xl border border-indigo-100 shadow-inner">🧠</span>
            <div>
              <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight leading-none">ResearchPaper</h1>
              <span className="text-xs font-semibold text-indigo-650 tracking-wider uppercase">AI Summarizer & Concepts visualizer</span>
            </div>
          </div>
          <button
            onClick={() => setCurrentPage('dashboard')}
            className="px-6 py-2 bg-gradient-to-r from-indigo-600 to-indigo-750 text-white rounded-xl font-bold text-sm hover:shadow-md active:scale-95 transition-all"
          >
            Dashboard Library
          </button>
        </div>
      </header>

      {/* Main container */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {currentPage === 'dashboard' && <DashboardView />}
        {currentPage === 'reader' && selectedPaper && <ReaderView />}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white mt-16 py-8">
        <div className="max-w-7xl mx-auto px-6 text-center text-gray-500 text-sm">
          <p className="font-semibold">Research Paper Summarizer & Concept Visualizer • Built with React + Express + Groq AI</p>
          <p className="text-xs text-gray-400 mt-1">Providing state-of-the-art PDF text extraction, summary generation, and interactive quizzes.</p>
        </div>
      </footer>

      {/* Gorgeous Overlay Dialog for Concept Explanations */}
      {activeExplanation && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl transform scale-100 transition-all border border-indigo-50 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <h3 className="text-xl font-extrabold text-indigo-900 flex items-center gap-2.5">
                <span className="text-2xl bg-indigo-50 p-1.5 rounded-lg">💡</span> {activeExplanation.term}
              </h3>
              <button
                onClick={() => setActiveExplanation(null)}
                className="text-gray-400 hover:text-gray-600 font-extrabold text-xl p-1 hover:bg-slate-50 rounded-lg transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="bg-indigo-50/50 p-5 rounded-xl border border-indigo-100 text-gray-700 leading-relaxed font-medium">
              {activeExplanation.explanation}
            </div>
            
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setActiveExplanation(null)}
                className="bg-indigo-650 hover:bg-indigo-750 text-white px-6 py-2.5 rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition-all active:scale-95"
              >
                Understood, close drawer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Flashcard study mode component
const FlashcardStudyMode = ({ flashcards }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const handleNext = () => {
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % flashcards.length);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + flashcards.length) % flashcards.length);
  };

  const current = flashcards[currentIndex];

  return (
    <div className="space-y-6 max-w-xl mx-auto py-4">
      <div className="flex justify-between items-center text-sm font-semibold text-gray-500 px-2">
        <span>🎓 Flashcards Practice</span>
        <span>Card {currentIndex + 1} of {flashcards.length}</span>
      </div>

      <div
        onClick={() => setIsFlipped(!isFlipped)}
        className="h-80 bg-gradient-to-br from-indigo-600 via-indigo-700 to-purple-800 rounded-2xl shadow-xl cursor-pointer flex items-center justify-center transition-all duration-300 relative overflow-hidden select-none hover:shadow-2xl border border-indigo-500/10 group"
      >
        <div className="absolute top-4 right-4 text-xs font-bold text-indigo-200/50 bg-white/10 px-3 py-1 rounded-full uppercase tracking-wider">
          Difficulty: {current.difficulty || 'medium'}
        </div>
        
        {/* Subtle glowing mesh */}
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-white/5 rounded-full blur-3xl pointer-events-none group-hover:scale-110 transition-transform duration-700" />
        
        <div className="text-white text-center px-10 text-xl font-extrabold leading-relaxed">
          {isFlipped ? (
            <span className="text-indigo-50 font-medium whitespace-pre-wrap">{current.back}</span>
          ) : (
            <span className="text-white font-black">{current.front}</span>
          )}
        </div>
      </div>

      <p className="text-center text-xs font-bold text-indigo-600/60 animate-pulse">💡 Click anywhere on the card to flip between Question and Answer</p>

      <div className="flex gap-4 justify-center pt-2">
        <button
          onClick={handlePrev}
          className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-sm shadow-sm transition-all active:scale-95"
        >
          ← Previous Card
        </button>
        <button
          onClick={handleNext}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition-all active:scale-95"
        >
          Next Card →
        </button>
      </div>
    </div>
  );
};

// Quiz mode component
const QuizMode = ({ questions }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const current = questions[currentIndex];
  const isAnswered = selectedAnswer !== null;

  const handleSelectAnswer = (index) => {
    setSelectedAnswer(index);
    if (index === current.correct) {
      setScore((prev) => prev + 1);
    }
    setShowExplanation(true);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    } else {
      setQuizFinished(true);
    }
  };

  const resetQuiz = () => {
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setScore(0);
    setQuizFinished(false);
  };

  const progressPercent = ((currentIndex + 1) / questions.length) * 100;

  if (quizFinished) {
    return (
      <div className="max-w-md mx-auto bg-white p-8 rounded-2xl border border-gray-150 text-center shadow-md animate-scale-up py-10">
        <div className="text-6xl mb-4">🏆</div>
        <h3 className="text-2xl font-black text-slate-800">Quiz Assessment Complete!</h3>
        <p className="text-slate-500 mt-2 font-medium">You scored</p>
        <div className="text-5xl font-black text-indigo-600 my-4 bg-indigo-50 py-4 rounded-xl border border-indigo-100 max-w-xs mx-auto">
          {score} / {questions.length}
        </div>
        <p className="text-sm font-semibold text-slate-600 mb-6">
          {score === questions.length 
            ? '🌟 Perfect Score! You grasped this paper exceptionally well!' 
            : '📚 Great attempt! Review the flashcards and try again.'}
        </p>
        <button
          onClick={resetQuiz}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-bold shadow-md hover:shadow-lg transition-all active:scale-95"
        >
          Retake Quiz
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto py-2">
      <div className="flex justify-between items-center text-sm font-bold text-gray-500 px-1">
        <span>Question {currentIndex + 1} of {questions.length}</span>
        <span className="text-indigo-650 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100 shadow-inner">
          Score: {score}
        </span>
      </div>

      <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden shadow-inner">
        <div
          className="bg-gradient-to-r from-indigo-500 to-purple-600 h-2.5 rounded-full transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="bg-white p-6 rounded-xl border border-gray-150 shadow-sm space-y-6">
        <h3 className="text-lg font-extrabold text-gray-850 leading-relaxed">{current.question}</h3>

        <div className="space-y-3">
          {current.options.map((option, index) => (
            <button
              key={index}
              onClick={() => !isAnswered && handleSelectAnswer(index)}
              disabled={isAnswered}
              className={`w-full text-left p-4 rounded-xl font-semibold transition-all border-2 text-sm ${
                selectedAnswer === index
                  ? index === current.correct
                    ? 'bg-green-50 border-green-500 text-green-950 shadow-sm'
                    : 'bg-red-50 border-red-500 text-red-950 shadow-sm'
                  : index === current.correct && isAnswered
                    ? 'bg-green-50 border-green-500 text-green-950 opacity-80'
                    : 'bg-slate-50 border-gray-100 text-gray-700 hover:border-indigo-350 hover:bg-white'
              } ${isAnswered && index !== selectedAnswer && index !== current.correct && 'opacity-40'}`}
            >
              <div className="flex items-center gap-3">
                <span className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold ${
                  selectedAnswer === index
                    ? index === current.correct ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                    : index === current.correct && isAnswered ? 'bg-green-500 text-white' : 'bg-slate-200 text-slate-700'
                }`}>
                  {String.fromCharCode(65 + index)}
                </span>
                <span>{option}</span>
              </div>
            </button>
          ))}
        </div>

        {showExplanation && (
          <div className="bg-indigo-50/50 p-5 rounded-xl border border-indigo-100 text-slate-800 animate-slide-down">
            <p className="text-xs font-bold text-indigo-900 mb-1.5 flex items-center gap-1">
              <span>📝</span> Explain Answer:
            </p>
            <p className="text-sm font-medium leading-relaxed">{current.explanation}</p>
          </div>
        )}
      </div>

      {isAnswered && (
        <button
          onClick={handleNext}
          className="w-full bg-gradient-to-r from-indigo-600 to-indigo-750 text-white py-3.5 rounded-xl font-bold shadow-md hover:shadow-lg transition-all active:scale-95"
        >
          {currentIndex === questions.length - 1 ? 'Finish Assessment' : 'Next Question →'}
        </button>
      )}
    </div>
  );
};

export default ResearchPaperSummarizer;
