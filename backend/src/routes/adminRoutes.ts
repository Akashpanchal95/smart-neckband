import { Router } from 'express';
import { authenticateAdmin } from '../middleware/adminAuth';
import { logger } from '../utils/logger';
import { asyncHandler } from '../utils/asyncHandler';

import { AdminAuthController } from '../controllers/admin/adminAuthController';
import { AdminUserController } from '../controllers/admin/adminUserController';
import { AdminDeviceController } from '../controllers/admin/adminDeviceController';
import { AdminVetsController } from '../controllers/admin/adminVetsController';
import { AdminAnalyticsController } from '../controllers/admin/adminAnalyticsController';
import { AdminDashboardController } from '../controllers/admin/adminDashboardController';

const router = Router();

// Debug middleware for admin routes
router.use((req, res, next) => {
    logger.info(`[AdminRouter] ${req.method} ${req.url}`);
    next();
});

// --- Public Admin Routes ---
router.post('/register', asyncHandler(AdminAuthController.register));
router.post('/login', asyncHandler(AdminAuthController.login));

// --- Protected Admin Routes ---
router.use(authenticateAdmin);

// Dashboard & Metrics
router.get('/dashboard', asyncHandler(AdminDashboardController.getDashboardStats));
router.get('/alerts', asyncHandler(AdminDashboardController.getAlerts));
router.get('/logs', asyncHandler(AdminDashboardController.getAuditLogs));
router.get('/reliability/incidents', asyncHandler(AdminDashboardController.getReliabilityIncidents));

// User Management
router.get('/users', asyncHandler(AdminUserController.getUsers));
router.post('/users', asyncHandler(AdminUserController.createUser));
router.patch('/users/:id', asyncHandler(AdminUserController.updateUser));
router.patch('/users/:id/status', asyncHandler(AdminUserController.updateUserStatus));
router.delete('/users/:id', asyncHandler(AdminUserController.deleteUser));

// Device & Lost Pet Management
router.get('/devices', asyncHandler(AdminDeviceController.getDevices));
router.patch('/devices/:id/assign', asyncHandler(AdminDeviceController.assignDevice));
router.get('/lost-pets', asyncHandler(AdminDeviceController.getLostPets));
router.get('/lost-pets/:id/route', asyncHandler(AdminDeviceController.getLostPetRoute));

// Vet & Partner Management
router.get('/vets', asyncHandler(AdminVetsController.getVets));
router.post('/vets/register', asyncHandler(AdminVetsController.registerVet));
router.patch('/vets/:id/verify', asyncHandler(AdminVetsController.verifyVet));
router.get('/partners/keys', asyncHandler(AdminVetsController.getPartnerKeys));
router.post('/partners/keys', asyncHandler(AdminVetsController.createPartnerKey));
router.delete('/partners/keys/:id', asyncHandler(AdminVetsController.deletePartnerKey));

// Analytics & AI Governance
router.get('/analytics/locations', asyncHandler(AdminAnalyticsController.getLocations));
router.get('/analytics/breed-benchmarks', asyncHandler(AdminAnalyticsController.getBreedBenchmarks));
router.get('/ai/configs', asyncHandler(AdminAnalyticsController.getAIConfigs));
router.get('/ai/thresholds', asyncHandler(AdminAnalyticsController.getAIThresholds));
router.patch('/ai/thresholds/:id', asyncHandler(AdminAnalyticsController.updateAIThreshold));

// Helper routes
router.get('/dogs/unassigned', asyncHandler(async (req, res) => {
    // Keeping this simple internal helper here for now or could move to a common dog controller
    const { pool } = require('../db');
    const result = await pool.query('SELECT id, name FROM dogs WHERE device_id IS NULL');
    res.json(result.rows);
}));

export default router;





