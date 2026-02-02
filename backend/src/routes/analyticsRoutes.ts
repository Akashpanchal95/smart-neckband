import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { AnalyticsController } from '../controllers/analyticsController';

const router = Router();

router.get('/trends/:dogId', asyncHandler(AnalyticsController.getTrends));
router.get('/benchmarks/:breed', asyncHandler(AnalyticsController.getBenchmarks));
router.get('/summary/:dogId', asyncHandler(AnalyticsController.getSummary));
router.get('/comparison/:dogId', asyncHandler(AnalyticsController.getComparison));

export default router;
