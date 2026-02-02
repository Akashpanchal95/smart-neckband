import { Router } from 'express';
import { AIService } from '../services/aiService';

const router = Router();

// GET /api/dogs/:id/insights - Get AI health insights for a dog
router.get('/:id/insights', async (req, res) => {
    const { id } = req.params;

    try {
        const insights = await AIService.getInsights(Number(id));
        res.json(insights);
    } catch (err) {
        console.error(`[GET /api/dogs/${id}/insights] Error:`, err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
