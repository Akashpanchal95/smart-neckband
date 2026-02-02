import { Router } from 'express';
import { VoiceMessageService } from '../services/voiceMessageService';

const router = Router();

/**
 * POST /api/voice/send
 * Send voice message to dog's neckband
 */
router.post('/send', async (req, res) => {
    const { dogId, userId, audioData } = req.body;

    if (!dogId || !userId || !audioData) {
        return res.status(400).json({ error: 'dogId, userId, and audioData are required' });
    }

    if (!audioData.url && !audioData.base64) {
        return res.status(400).json({ error: 'Either audioData.url or audioData.base64 must be provided' });
    }

    try {
        const voiceMessage = await VoiceMessageService.sendVoiceMessage(
            Number(dogId),
            Number(userId),
            audioData
        );
        res.status(201).json(voiceMessage);
    } catch (err: any) {
        console.error('[POST /api/voice/send] Error:', err);
        res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
});

/**
 * GET /api/voice/dog/:dogId/history
 * Get voice message history for a dog
 */
const MAX_VOICE_HISTORY_LIMIT = 20;
router.get('/dog/:dogId/history', async (req, res) => {
    const { dogId } = req.params;
    const requested = parseInt(req.query.limit as string) || 10;
    const limit = Math.min(Math.max(1, requested), MAX_VOICE_HISTORY_LIMIT);

    try {
        const history = await VoiceMessageService.getMessageHistory(Number(dogId), limit);
        res.json(history);
    } catch (err: any) {
        console.error(`[GET /api/voice/dog/${dogId}/history] Error:`, err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

/**
 * POST /api/voice/:id/ack/delivery
 * Acknowledge delivery from device (called by device/MQTT callback)
 */
router.post('/:id/ack/delivery', async (req, res) => {
    const { id } = req.params;
    const { mqttMessageId } = req.body;

    if (!mqttMessageId) {
        return res.status(400).json({ error: 'mqttMessageId is required' });
    }

    try {
        await VoiceMessageService.acknowledgeDelivery(Number(id), mqttMessageId);
        res.json({ message: 'Delivery acknowledged' });
    } catch (err: any) {
        console.error(`[POST /api/voice/${id}/ack/delivery] Error:`, err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

/**
 * POST /api/voice/:id/ack/playback
 * Acknowledge playback from device (called by device/MQTT callback)
 */
router.post('/:id/ack/playback', async (req, res) => {
    const { id } = req.params;
    const { mqttMessageId } = req.body;

    if (!mqttMessageId) {
        return res.status(400).json({ error: 'mqttMessageId is required' });
    }

    try {
        await VoiceMessageService.acknowledgePlayback(Number(id), mqttMessageId);
        res.json({ message: 'Playback acknowledged' });
    } catch (err: any) {
        console.error(`[POST /api/voice/${id}/ack/playback] Error:`, err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

/**
 * POST /api/voice/:id/failure
 * Report playback failure from device
 */
router.post('/:id/failure', async (req, res) => {
    const { id } = req.params;
    const { errorMessage } = req.body;

    if (!errorMessage) {
        return res.status(400).json({ error: 'errorMessage is required' });
    }

    try {
        await VoiceMessageService.handlePlaybackFailure(Number(id), errorMessage);
        res.json({ message: 'Failure recorded' });
    } catch (err: any) {
        console.error(`[POST /api/voice/${id}/failure] Error:`, err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

/**
 * POST /api/voice/:id/retry
 * Retry a failed voice message
 */
router.post('/:id/retry', async (req, res) => {
    const { id } = req.params;

    try {
        const voiceMessage = await VoiceMessageService.retryMessage(Number(id));
        res.json(voiceMessage);
    } catch (err: any) {
        console.error(`[POST /api/voice/${id}/retry] Error:`, err);
        res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
});

export default router;
