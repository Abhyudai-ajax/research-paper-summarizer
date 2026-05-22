# 🚀 Research Paper Summarizer

An AI-powered Research Paper Summarizer platform built with **React**, **Node.js**, **Express**, **MongoDB Atlas**, and **Groq AI**.

This project helps users:

* Upload research papers
* Generate AI summaries
* Create flashcards
* Generate quizzes
* Extract important concepts
* Manage research documents efficiently

---

# 📌 Features

## ✅ Frontend

* Modern React UI
* Tailwind CSS styling
* File upload interface
* Research paper dashboard
* Interactive AI responses
* Responsive design

## ✅ Backend

* Express.js REST API
* MongoDB Atlas integration
* Groq AI integration
* Paper upload handling
* Health monitoring endpoint
* Modular backend architecture

## ✅ AI Features

* AI-generated summaries
* Flashcard generation
* Quiz generation
* Key point extraction
* Research assistance

---

# 🛠️ Tech Stack

## Frontend

* React
* Vite
* Tailwind CSS
* Axios

## Backend

* Node.js
* Express.js
* MongoDB Atlas
* Mongoose
* Multer
* Groq API

---

# 📂 Project Structure

```bash
research-paper-summarizer/
│
├── backend/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── temp/
│   ├── server.js
│   ├── .env
│   └── package.json
│
├── public/
├── src/
│   ├── components/
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
│
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

---

# ⚙️ Backend Setup

## 1️⃣ Clone Repository

```bash
git clone https://github.com/Abhyudai-ajax/research-paper-summarizer.git
cd research-paper-summarizer
```

---

## 2️⃣ Backend Installation

```bash
cd backend
npm install
```

---

## 3️⃣ Configure Environment Variables

Create `.env` inside `backend/`

```env
PORT=5000
MONGODB_URI=your_mongodb_uri
GROQ_API_KEY=your_groq_api_key
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

---

## 4️⃣ Run Backend

```bash
npm run dev
```

Expected Output:

```bash
✅ Connected to MongoDB Atlas/Local Server.
🚀 Express Server running on http://localhost:5000
```

---

# 💻 Frontend Setup

## Install Frontend Dependencies

```bash
npm install
```

---

## Run Frontend

```bash
npm run dev
```

Expected:

```bash
Local: http://localhost:5173
```

---

# 🌐 API Endpoints

## Health Check

```http
GET /api/health
```

---

## Upload Paper

```http
POST /api/upload
```

---

## Generate Summary

```http
POST /api/summary
```

---

## Generate Flashcards

```http
POST /api/flashcards
```

---

## Generate Quiz

```http
POST /api/quiz
```

---

# 🧠 Future Improvements

* PDF text extraction
* Authentication system
* Research paper search
* AI chat assistant
* Export summaries as PDF
* Multi-user support
* Cloud deployment

---

# 🔐 Environment Variables

| Variable     | Description                     |
| ------------ | ------------------------------- |
| PORT         | Backend port                    |
| MONGODB_URI  | MongoDB Atlas connection string |
| GROQ_API_KEY | Groq AI API key                 |
| NODE_ENV     | Development/Production mode     |
| CORS_ORIGIN  | Frontend URL                    |

---

# 🚀 Deployment Ideas

## Frontend

* Vercel
* Netlify

## Backend

* Render
* Railway
* Cyclic

## Database

* MongoDB Atlas

---

# 👨‍💻 Author

### Abhyudai Ajax

GitHub:
[https://github.com/Abhyudai-ajax](https://github.com/Abhyudai-ajax)

---

# ⭐ Support

If you like this project:

* Star the repository
* Fork the project
* Contribute improvements

---

# 📜 License

This project is open-source and available under the MIT License.
