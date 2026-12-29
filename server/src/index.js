const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const config = require('./config');
const { getDb } = require('./db/database');
const { migrate } = require('./db/schema');
const { runSeed } = require('./db/seed');
const { attachUser } = require('./middleware/auth');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const notesRoutes = require('./routes/notes');
const learningRoutes = require('./routes/learning');
const quizzesRoutes = require('./routes/quizzes');
const bookmarksRoutes = require('./routes/bookmarks');
const dashboardRoutes = require('./routes/dashboard');
const adminRoutes = require('./routes/admin');

// Initialize database schema & seed idempotently on startup
const db = getDb();
migrate(db);
const catCount = db.prepare('SELECT COUNT(*) AS c FROM note_categories').get().c;
if (catCount === 0) {
  runSeed();
}

const app = express();

// Security headers (CSP configured cleanly for React + Google Fonts + Recharts)
app.use(helmet({
  contentSecurityPolicy: config.isProd ? undefined : false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use(cors({
  origin(origin, callback) {
    if (!origin || config.corsOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
}));

app.use(rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());
app.use(attachUser);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Termwise API',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: config.env,
  });
});

// REST API Routes
app.use('/api/auth', authRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/quizzes', quizzesRoutes);
app.use('/api/bookmarks', bookmarksRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);

// Serve built frontend in production
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.use('/api', notFoundHandler);
}

app.use(notFoundHandler);
app.use(errorHandler);

if (require.main === module) {
  app.listen(config.port, () => {
    console.log(`[Termwise Server] Running on http://localhost:${config.port} (${config.env})`);
  });
}

module.exports = app;
