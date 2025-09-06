const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const studentRoutes = require('./routes/students');
const studentProfileRoutes = require('./routes/student-profiles');
const dynamicProfileRoutes = require('./routes/dynamic-profiles');
const counselorRoutes = require('./routes/counselors');
const adminRoutes = require('./routes/admin');
const adminProfileFieldsRoutes = require('./routes/admin-profile-fields');
const adminDocumentTemplatesRoutes = require('./routes/admin-document-templates');

const { errorHandler } = require('./middleware/errorHandler');
const { notFound } = require('./middleware/notFound');

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.'
  }
});
app.use(limiter);

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/student-profiles', studentProfileRoutes);
app.use('/api/dynamic-profiles', dynamicProfileRoutes);
app.use('/api/counselors', counselorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin/profile-fields', adminProfileFieldsRoutes);
app.use('/api/admin/document-templates', adminDocumentTemplatesRoutes);

// Welcome route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to EduAdvise CRM API',
    version: '2.0.0',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      students: '/api/students',
      'student-profiles': '/api/student-profiles',
      'dynamic-profiles': '/api/dynamic-profiles',
      counselors: '/api/counselors',
      admin: '/api/admin',
      'admin-profile-fields': '/api/admin/profile-fields',
      'admin-document-templates': '/api/admin/document-templates'
    }
  });
});

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 EduAdvise CRM Server running on port ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
});

module.exports = app;
