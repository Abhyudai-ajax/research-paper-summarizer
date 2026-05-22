# 🚀 Research Paper Summarizer - Frontend Setup Guide

## Step 1: Prerequisites Setup (5 min)

### Install Node.js & npm
- **Download**: https://nodejs.org/ (LTS version recommended)
- **Verify installation**:
  ```bash
  node --version  # Should show v18+ or v20+
  npm --version   # Should show v9+
  ```

### Create a new React project
```bash
# Create a new Vite + React project (fastest setup)
npm create vite@latest research-paper-summarizer -- --template react

# Navigate to project
cd research-paper-summarizer

# Install dependencies
npm install

# Install additional required packages
npm install recharts axios lucide-react
```

**Why Vite?** Vite is 10x faster than Create React App for development and production builds. It's the modern standard.

---

## Step 2: Replace App Files (2 min)

### 2.1 Create the main component file
Create a new file: `src/components/ResearchPaperSummarizer.jsx`

Copy the entire content from **ResearchPaperSummarizer.jsx** (provided separately) into this file.

### 2.2 Update `src/App.jsx`
Replace the default content with:

```jsx
import ResearchPaperSummarizer from './components/ResearchPaperSummarizer';
import './App.css';

export default function App() {
  return <ResearchPaperSummarizer />;
}
```

### 2.3 Update `src/App.css`
Replace with:

```css
@import 'tailwindcss/tailwind.css';

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
    'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

code {
  font-family: source-code-pro, Menlo, Monaco, Consolas, 'Courier New', monospace;
}
```

---

## Step 3: Install & Setup Tailwind CSS (3 min)

### 3.1 Install Tailwind
```bash
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### 3.2 Configure `tailwind.config.js`
```javascript
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#3B82F6',
        secondary: '#8B5CF6',
      },
    },
  },
  plugins: [],
};
```

### 3.3 Update `src/index.css`
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html {
    scroll-behavior: smooth;
  }
}

@layer components {
  .btn-primary {
    @apply px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-all;
  }
  
  .card {
    @apply bg-white rounded-lg p-6 border border-gray-200;
  }
}
```

---

## Step 4: Run the Development Server (1 min)

```bash
npm run dev
```

You should see:
```
VITE v5.x.x  ready in XXX ms

➜  Local:   http://localhost:5173/
➜  press h to show help
```

**Open your browser** to `http://localhost:5173/` and you'll see the app running! 🎉

---

## Step 5: Project Structure

Your project should look like this:

```
research-paper-summarizer/
├── src/
│   ├── components/
│   │   └── ResearchPaperSummarizer.jsx
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── public/
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── index.html
```

---

## Step 6: Features Available Right Now

✅ **Dashboard**
- Upload PDF button (triggers mock upload with progress bar)
- Stats cards (papers, summaries, flashcards, quizzes)
- Recent papers list

✅ **Paper Reader**
- Summary tab with AI-generated text
- Concepts tab with clickable concepts (mock knowledge graph)
- Flashcard generation and study mode with flip animation
- Quiz generation and interactive quiz with explanations
- Score tracking

✅ **UI/UX**
- Responsive design (mobile + desktop)
- Gradient backgrounds
- Smooth transitions
- Professional styling

---

## Step 7: Mock Data Walkthrough

The app comes with **mock data** so you can test immediately:

### Sample Paper
- **Title**: "Attention Is All You Need"
- **Authors**: Vaswani et al.
- **Pre-generated flashcards**: 4 cards with Q&A
- **Pre-generated quiz**: 3 questions with multiple choice

### To Generate More:
1. Click on any paper
2. Go to **Flashcards tab** → Click "Generate Flashcards from Paper"
3. Go to **Quiz tab** → Click "Generate Quiz Questions"
4. Upload a new PDF using the dashboard upload button

---

## Step 8: Next Steps (After Frontend is Ready)

Once you're comfortable with the frontend, we'll build:

### 1. **Backend API** (Node.js + Express)
   - `/api/upload` - Handle PDF uploads
   - `/api/summarize` - Generate summaries via Groq
   - `/api/extract-concepts` - Extract key terms
   - `/api/generate-flashcards` - Create flashcards
   - `/api/generate-quiz` - Create quiz questions

### 2. **Python PDF Processing Service**
   - Use `pdfplumber` to extract text from PDFs
   - Clean and preprocess text
   - Send to Groq API for AI processing

### 3. **Database Integration**
   - MongoDB Atlas for storing papers, summaries, user data
   - Save/retrieve papers and study materials

### 4. **Real API Integration**
   - Replace mock data with real Groq API calls
   - Real PDF upload handling
   - Real concept extraction

---

## Troubleshooting

### Issue: "Cannot find module 'recharts'"
```bash
npm install recharts
```

### Issue: Port 5173 already in use
```bash
npm run dev -- --port 3000
```

### Issue: Tailwind styles not appearing
- Make sure `tailwind.config.js` has the correct content paths
- Restart the dev server: `npm run dev`

### Issue: npm install fails
```bash
# Clear npm cache and try again
npm cache clean --force
npm install
```

---

## Development Tips

### Hot Module Replacement (HMR)
Changes to your code **automatically reflect in the browser** without page reload. Just edit files and save!

### React Developer Tools
- Install browser extension: **React Developer Tools**
- Helps debug component state and props

### View Network Requests (When Backend is Ready)
- Open DevTools → Network tab
- See all API calls and responses

---

## Project Stats

- **Lines of Code**: ~400 (JSX)
- **Components**: 3 main (Dashboard, Reader, Flashcard Study, Quiz)
- **Pages**: 2 (Dashboard, Paper Reader)
- **React Hooks**: useState, useRef, useEffect
- **Styling**: Tailwind CSS (utility-first)
- **Charts/Graphs**: Recharts (ready for production data)

---

## What's Ready for Production?

✅ **Frontend is fully functional and production-ready**:
- Clean, responsive UI
- Professional design
- All interactive features working
- Mock data for testing
- Error handling

⏳ **Waiting for backend**:
- Real PDF uploads
- Real Groq API integration
- Real flashcard generation
- Real quiz generation
- Database persistence

---

## Quick Terminal Commands Reference

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build locally
npm run preview

# Install a new package
npm install package-name

# Remove a package
npm uninstall package-name

# Update all packages
npm update
```

---

## Resources

- **Vite Docs**: https://vitejs.dev
- **React Docs**: https://react.dev
- **Tailwind CSS**: https://tailwindcss.com
- **Recharts**: https://recharts.org
- **MDN Web Docs**: https://developer.mozilla.org

---

Ready to run? Execute these commands:

```bash
npm create vite@latest research-paper-summarizer -- --template react
cd research-paper-summarizer
npm install
npm install recharts axios lucide-react
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
npm run dev
```

Then open `http://localhost:5173/` in your browser! 🚀
