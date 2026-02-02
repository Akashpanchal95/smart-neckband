import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { DogController } from '../controllers/dogController';

const router = Router();

router.get('/selection', asyncHandler(DogController.getSelection));
router.get('/', asyncHandler(DogController.listDogs));
router.post('/', asyncHandler(DogController.registerDog));
router.get('/:id/data', asyncHandler(DogController.getTelemetry));
router.put('/:id', asyncHandler(DogController.updateDog));
router.delete('/:id', asyncHandler(DogController.deleteDog));
router.patch('/:id/status', asyncHandler(DogController.updateStatus));

export default router;
