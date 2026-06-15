import { Router } from 'express';
import { sessionController } from '../controllers/session.controller';

const router = Router();

router.get('/', sessionController.getAllSessions);
router.get('/:id', sessionController.getSessionById);

export default router;
