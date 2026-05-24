import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import http from 'http';
import { config } from './config';
import { loadSeed } from './seed';
import { JobStore } from './store';
import { StateMachineRunner } from './stateMachine';
import { healthRouter } from './routes/health';
import { buildJobsRouter } from './routes/jobs';
import { buildSocketServer } from './socket';
import { log } from './logger';

const main = (): void => {
  loadSeed(config.seedPath);
  log('info', 'seed.loaded', { path: config.seedPath });

  const app = express();

  app.use(
    cors({
      origin: config.corsOrigin,
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Authorization', 'Content-Type'],
    }),
  );
  app.use(express.json());

  // Catch invalid JSON bodies emitted by express.json and turn them into 400 {"error":...}.
  app.use((err: Error & { type?: string }, _req: Request, res: Response, next: NextFunction) => {
    if (err && err.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Invalid JSON in request body' });
      return;
    }
    next(err);
  });

  app.use(healthRouter);

  const store = new JobStore();
  const httpServer = http.createServer(app);
  const { emit } = buildSocketServer(httpServer, config.corsOrigin);
  const runner = new StateMachineRunner(
    store,
    emit,
    config.transitionToRunningMs,
    config.transitionToTerminalMs,
  );

  app.use('/api', buildJobsRouter(store, runner));

  // Fallback for unknown /api/* routes still returns the canonical error shape.
  app.use((_req, res) => {
    res.status(404).json({ error: 'Not Found' });
  });

  // Final error handler for unexpected errors.
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    log('error', 'server.unhandled_error', { error: err.message, stack: err.stack });
    res.status(500).json({ error: 'Internal Server Error' });
  });

  httpServer.listen(config.port, () => {
    log('info', 'server.listening', {
      port: config.port,
      cors_origin: config.corsOrigin,
      transition_to_running_ms: config.transitionToRunningMs,
      transition_to_terminal_ms: config.transitionToTerminalMs,
    });
  });
};

main();
