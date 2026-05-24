import { Request, Response, Router } from 'express';
import { requireAuth } from '../auth';
import { JobStore } from '../store';
import { StateMachineRunner } from '../stateMachine';
import { validateCreateJob } from '../validation';
import { log } from '../logger';

export const buildJobsRouter = (store: JobStore, runner: StateMachineRunner): Router => {
  const router = Router();
  router.use(requireAuth);

  router.get('/jobs', (req: Request, res: Response): void => {
    const userId = req.userId as string;
    const jobs = store.listByUser(userId).map((j) => store.toResponse(j));
    res.status(200).json(jobs);
  });

  router.get('/jobs/:id', (req: Request, res: Response): void => {
    const userId = req.userId as string;
    const id = req.params.id as string;
    const job = store.get(id);
    if (!job || job.user_id !== userId) {
      res.status(404).json({ error: 'Job not found' });
      return;
    }
    res.status(200).json(store.toResponse(job));
  });

  router.post('/jobs', (req: Request, res: Response): void => {
    const userId = req.userId as string;
    const result = validateCreateJob(req.body);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    const job = store.create({ user_id: userId, ...result.data });
    runner.schedule(job);
    log('info', 'job.created', {
      job_id: job.id,
      user_id: userId,
      asset_id: job.asset_id,
      operation: job.operation,
    });
    res.status(201).json(store.toResponse(job));
  });

  return router;
};
