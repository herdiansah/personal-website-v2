const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const { testConnection } = require('./config/database');
const { updateFallbackData } = require('./utils/fallbackDataUpdater');

// Import routes
const projectsRouter = require('./routes/projects');
const skillsRouter = require('./routes/skills');
const contactRouter = require('./routes/contact');
const analyticsRouter = require('./routes/analytics');
const adminRouter = require('./routes/admin');
const authRouter = require('./routes/auth');

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS configuration
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:3001',
    'http://127.0.0.1:3001',
    'https://herdiansah.com'  ],
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting - more lenient for development
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs (increased for development)
  message: {
    error: 'Too many requests from this IP, please try again later.'
  },
  // Skip rate limiting for successful requests to reduce noise during development
  skipSuccessfulRequests: false,
  // Don't rate limit if status code is less than 400
  skipFailedRequests: false,
  // Standard headers to help with rate limiting
  standardHeaders: true,
  // Legacy headers for older clients
  legacyHeaders: false,
});

app.use('/api/', limiter);

// General middleware
app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Maintenance mode middleware
app.use(async (req, res, next) => {
  try {
    // Skip maintenance check for admin routes, auth routes, and ALL API routes
    if (req.path.startsWith('/admin') ||
        req.path.startsWith('/auth') ||
        req.path.startsWith('/api/') ||
        req.path.startsWith('/uploads') ||
        req.path.endsWith('.css') ||
        req.path.endsWith('.js') ||
        req.path.endsWith('.ico') ||
        req.path.endsWith('.png') ||
        req.path.endsWith('.jpg') ||
        req.path.endsWith('.jpeg') ||
        req.path.endsWith('.gif') ||
        req.path.endsWith('.svg') ||
        req.path.endsWith('.json')) {
      return next();
    }

    // Check maintenance mode setting
    const settings = await require('./config/database').query('SELECT setting_value FROM site_settings WHERE setting_key = ?', ['maintenance_mode']);

    if (settings.length > 0 && settings[0].setting_value === 'true') {
      // Get maintenance message
      const messageResult = await require('./config/database').query('SELECT setting_value FROM site_settings WHERE setting_key = ?', ['maintenance_message']);
      const maintenanceMessage = messageResult.length > 0 ? messageResult[0].setting_value : 'We are currently undergoing maintenance. Please check back soon.';

      // Return maintenance page
      return res.status(503).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Maintenance Mode - HERDIANSAH Portfolio</title>
            <style>
                * {
                    margin: 0;
                    padding: 0;
                    box-sizing: border-box;
                }

                body {
                    font-family: 'Arial', sans-serif;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    min-height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .maintenance-container {
                    text-align: center;
                    max-width: 600px;
                    padding: 40px;
                    background: rgba(0, 0, 0, 0.3);
                    border-radius: 20px;
                    backdrop-filter: blur(10px);
                    box-shadow: 0 25px 45px rgba(0, 0, 0, 0.2);
                }

                .maintenance-icon {
                    font-size: 80px;
                    margin-bottom: 20px;
                }

                .maintenance-title {
                    font-size: 2.5em;
                    margin-bottom: 20px;
                    font-weight: 300;
                }

                .maintenance-message {
                    font-size: 1.2em;
                    line-height: 1.6;
                    margin-bottom: 30px;
                    opacity: 0.9;
                }

                .maintenance-info {
                    font-size: 0.9em;
                    opacity: 0.7;
                }

                @keyframes pulse {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.5; }
                }

                .maintenance-icon {
                    animation: pulse 2s infinite;
                }
            </style>
        </head>
        <body>
            <div class="maintenance-container">
                <div class="maintenance-icon">🔧</div>
                <h1 class="maintenance-title">Under Maintenance</h1>
                <p class="maintenance-message">${maintenanceMessage}</p>
                <p class="maintenance-info">We'll be back online shortly. Thank you for your patience!</p>
            </div>
        </body>
        </html>
      `);
    }

    next();
  } catch (error) {
    // If there's an error checking maintenance mode, continue normally
    console.error('Error checking maintenance mode:', error);
    next();
  }
});

// Static files for uploads
app.use('/uploads', express.static('uploads'));

// Serve static files from public directory
app.use(express.static('public'));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Maintenance status endpoint
app.get('/api/maintenance-status', async (req, res) => {
  try {
    const maintenanceResult = await require('./config/database').query('SELECT setting_value FROM site_settings WHERE setting_key = ?', ['maintenance_mode']);
    const messageResult = await require('./config/database').query('SELECT setting_value FROM site_settings WHERE setting_key = ?', ['maintenance_message']);

    const maintenanceMode = maintenanceResult.length > 0 ? maintenanceResult[0].setting_value : 'false';
    const maintenanceMessage = messageResult.length > 0 ? messageResult[0].setting_value : 'We are currently undergoing maintenance. Please check back soon.';

    res.json({
      maintenance_mode: maintenanceMode,
      maintenance_message: maintenanceMessage
    });
  } catch (error) {
    console.error('Error checking maintenance status:', error);
    res.json({
      maintenance_mode: 'false',
      maintenance_message: 'Service unavailable'
    });
  }
});

// API routes
app.use('/api/projects', projectsRouter);
app.use('/api/skills', skillsRouter);
app.use('/api/contact', contactRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);

// Public settings endpoint
app.get('/api/settings', async (req, res) => {
  try {
    const { query } = require('./config/database');

    // Get specific settings needed for frontend
    const settingsResult = await query(`
      SELECT setting_key, setting_value
      FROM site_settings
      WHERE setting_key IN ('contact_email', 'github_url', 'linkedin_url', 'twitter_url', 'hero_title', 'hero_subtitle', 'about_text', 'site_title', 'site_description')
      ORDER BY setting_key
    `);

    // Convert to key-value object
    const settings = {};
    settingsResult.forEach(setting => {
      settings[setting.setting_key] = setting.setting_value;
    });

    res.json({ settings });
  } catch (error) {
    console.error('Error fetching public settings:', error);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// API info endpoint
app.get('/api', (req, res) => {
  res.json({
    message: 'HERDIANSAH Portfolio API',
    version: '1.0.0',
    endpoints: {
      projects: '/api/projects',
      skills: '/api/skills',
      contact: '/api/contact',
      analytics: '/api/analytics'
    },
    documentation: ''
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    message: `Cannot ${req.method} ${req.originalUrl}`,
    availableEndpoints: [
      'GET /api',
      'GET /api/projects',
      'GET /api/skills',
      'POST /api/contact',
      'POST /api/analytics'
    ]
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('❌ Global error handler:', error);

  // Handle specific error types
  if (error.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: 'File too large',
      message: 'The uploaded file exceeds the size limit'
    });
  }

  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      error: 'Duplicate entry',
      message: 'A record with this data already exists'
    });
  }

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation Error',
      message: error.message,
      details: error.details
    });
  }

  // Default error response
  res.status(error.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : error.message,
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : error.message,
    ...(process.env.NODE_ENV !== 'production' && { stack: error.stack })
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('👋 SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('💤 Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('👋 SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('💤 Process terminated');
    process.exit(0);
  });
});

// Start server
const server = app.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📡 API Base URL: http://localhost:${PORT}/api`);

  // Test database connection
  const dbConnected = await testConnection();
  if (!dbConnected) {
    console.error('⚠️  Failed to connect to database. Some features may not work.');
  } else {
    console.log('✅ All systems operational');

    // Update fallback data on server startup
    console.log('🔄 Updating fallback data...');
    const fallbackUpdated = await updateFallbackData();
    if (fallbackUpdated) {
      console.log('✅ Fallback data updated successfully');
    } else {
      console.log('⚠️  Failed to update fallback data');
    }
  }
});

module.exports = app;