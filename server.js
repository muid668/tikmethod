// ============================================================
//  TikMethod — TikTok editor portfolio + FFmpeg video optimizer
//  Node.js + Express + EJS + fluent-ffmpeg
// ============================================================
require('dotenv').config();
const express = require('express');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const path = require('path');
const config = require('./config/site');
const jobs = require('./services/jobs');
const contentService = require('./services/contentService');
const api = require('./routes/api');
const admin = require('./routes/admin');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(cookieParser());
app.use(express.urlencoded({ extended: false })); // admin login form

// সব page-e content + config পাঠাই
app.use((req, res, next) => {
  const content = contentService.get();
  res.locals.content = content;
  res.locals.links = contentService.getLinks();
  res.locals.site = {
    ...config,
    tagline: (content.profile && content.profile.tagline) || config.tagline,
  };
  res.locals.currentPath = req.path;
  next();
});

// Rate limit — upload abuse bondho
const limiter = rateLimit({
  windowMs: config.rateLimitWindowMin * 60 * 1000,
  max: config.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many requests. Please wait a few minutes and try again.' },
});
app.use('/api/optimize', limiter);
app.use('/api/upload', limiter);

app.use('/api', api);
app.use('/admin', admin);

// ---------- Pages ----------
app.get('/', (req, res) => res.render('index'));
app.get('/portfolio', (req, res) => res.render('portfolio'));
app.get('/services', (req, res) => res.render('services'));
app.get('/contact', (req, res) => res.render('contact'));
app.get('/tikmethod', (req, res) => res.render('tikmethod'));

// 404
app.use((req, res) => res.status(404).render('404'));

// Cleanup timer + server start
setInterval(() => jobs.cleanupOldFiles(), 60 * 60 * 1000);
jobs.cleanupOldFiles(); // start ei eibar

app.listen(config.port, '0.0.0.0', () => {
  console.log(`✅ TikMethod running → http://0.0.0.0:${config.port}`);
  console.log(`   ffmpeg: ${config.ffmpegPath}`);
});
