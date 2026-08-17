# Research Paper Summarizer

A full-stack application for uploading research papers, extracting text, generating AI summaries, building concept maps, creating flashcards, and testing understanding with quiz questions.

## Overview

This project combines a Vite + React frontend with an Express backend. Users can upload a PDF, inspect it in the reader, generate summaries and learning materials, and review results from a dashboard designed for research study workflows.

## Features

- PDF upload and validation
- Real PDF text extraction with a fallback for unreadable documents
- AI-powered summary generation using Groq when configured
- Concept extraction and interactive concept exploration
- Flashcard generation and card flipping study mode
- Quiz generation with score tracking and results display
- Local JSON fallback when MongoDB is unavailable
- Responsive dashboard and paper reader UI

## Tech Stack

Frontend:
- React
- Vite
- Tailwind CSS
- Recharts
- Axios

Backend:
- Node.js
- Express
- MongoDB + Mongoose
- Multer
- pdf-parse
- Groq API

## Folder Structure

```text
research-paper-summarizer/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── src/
│   ├── components/
│   ├── App.css
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .gitignore
├── FRONTEND_GUIDE.md
├── package.json
├── postcss.config.js
├── QUICK_REFERENCE.md
├── README.md
├── SETUP_GUIDE.md
├── tailwind.config.js
├── vite.config.js
└── index.html
```

## Environment Variables

Create a backend/.env file with values like:

```env
PORT=5000
MONGODB_URI=
GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile
```

Notes:
- Leave MONGODB_URI empty if you want to use the local JSON fallback.
- Do not commit .env files or expose API keys in frontend code.
- Keys only belong on the backend.

## Installation

Install frontend dependencies:

```bash
npm install
```

Install backend dependencies:

```bash
cd backend
npm install
```

## Running the App

Frontend:

```bash
npm run dev
```

Backend:

```bash
cd backend
npm run dev
```

The frontend runs on http://localhost:5173 and the backend on http://localhost:5000.

## API Endpoints

Health:

```http
GET /api/health
```

Paper library:

```http
GET /api/papers
GET /api/papers/:id
```

Upload PDF:

```http
POST /api/upload
```

Generate summary:

```http
POST /api/summary
POST /api/papers/:id/summary
```

Generate concepts:

```http
GET /api/concepts/:paperId
```

Generate flashcards:

```http
POST /api/flashcards
POST /api/papers/:id/flashcards
```

Generate quiz:

```http
POST /api/quiz
POST /api/papers/:id/quiz
```

## Groq Setup

1. Create a Groq account.
2. Generate an API key.
3. Set GROQ_API_KEY in backend/.env.
4. Restart the backend.

If the key is missing, the app falls back to generated mock data and still remains usable for local development.

## MongoDB Setup

MongoDB is optional during local development. If MONGODB_URI is blank, the app uses the local JSON fallback automatically.

To enable MongoDB:

```env
MONGODB_URI=mongodb://localhost:27017/research-papers
```

or use a MongoDB Atlas connection string.

## Local JSON Fallback

The backend includes a resilient local JSON storage layer so the app continues to work without MongoDB. The health endpoint reports the database status accordingly.

## Testing

Frontend build:

```bash
npm run build
```

Backend health check:

```bash
curl http://localhost:5000/api/health
```

Manual QA flow:
1. Upload a valid PDF
2. Verify the paper appears in the dashboard
3. Generate summary
4. Check concepts
5. Generate flashcards and flip through them
6. Generate a quiz and answer it
7. Confirm the score result is shown

## Screenshots

Add screenshots here after running the app locally.

## Deployment

The app is ready for standard Vite + Express deployment patterns:
- Frontend: Vercel or similar
- Backend: Render, Railway, or Netlify Functions-style hosting
- Database: optional MongoDB Atlas or JSON fallback for local testing

## Author

Abhyudai Ajax

---

# ⭐ Support

If you like this project:

* Star the repository
* Fork the project
* Contribute improvements

---

# 📜 License

This project is open-source and available under the MIT License.
