import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB, getDBStatus } from './config/db.js';
import paperRoutes from './routes/paperRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use('/api', paperRoutes);

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    timestamp: new Date().toISOString(),
    database: getDBStatus() ? 'MongoDB' : 'Local JSON Fallback',
    aiProvider: process.env.GROQ_API_KEY ? 'Groq AI Active' : 'Local Dynamic Fallback'
  });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

app.use((err, req, res, next) => {
  console.error('Express Error Handler:', err.message);
  return res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

const startServer = async () => {
  console.log('Starting Research Paper Summarizer Backend...');
  await connectDB();

  app.listen(PORT, () => {
    console.log('\x1b[36m%s\x1b[0m', `🚀 Express Server running on http://localhost:${PORT}`);
    console.log('\x1b[35m%s\x1b[0m', `📝 API Diagnostics available at http://localhost:${PORT}/api/health`);
  });
};

startServer();
