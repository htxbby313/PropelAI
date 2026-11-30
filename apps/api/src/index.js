const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { setupDb } = require('./db');
const setupRoutes = require('./routes');

async function createApp() {
  const app = express();

  app.use(helmet());
  app.disable('x-powered-by');
  app.use(cors({
    origin: process.env.CORS_ORIGIN || false,
    credentials: true,
  }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (req, res) => {
    res.json({ status: 'ok', message: 'Prop Pulse API is running' });
  });

  const db = await setupDb();
  app.use('/api', setupRoutes(db));
  app.use((err, req, res, next) => {
    console.error('Unhandled API error:', err);
    if (res.headersSent) return next(err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return { app, db };
}

async function startServer() {
  const port = Number(process.env.PORT || 3001);
  const { app, db } = await createApp();

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`Prop Pulse API listening on 0.0.0.0:${port}`);
  });

  const gracefulShutdown = async () => {
    console.log('Shutdown signal received: closing HTTP server');
    server.close(async () => {
      console.log('HTTP server closed');
      if (db) {
        await db.close();
        console.log('Database connection closed');
      }
      process.exit(0);
    });
    
    // Force exit if not closed in 5s
    setTimeout(() => {
      console.error('Could not close connections in time, forcefully shutting down');
      process.exit(1);
    }, 5000);
  };

  process.on('SIGTERM', gracefulShutdown);
  process.on('SIGINT', gracefulShutdown);
}

if (require.main === module) {
  startServer().catch(err => {
    console.error('Failed to start server:', err);
    process.exitCode = 1;
  });
}

module.exports = { createApp, startServer };
