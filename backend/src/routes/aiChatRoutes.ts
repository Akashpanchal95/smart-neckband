import { Router } from 'express';
import { AIChatService } from '../services/aiChatService';
import { getDogContextForAI } from '../services/dogContextForAI';
import { debugLog } from '../utils/debugLog';

const router = Router();

// POST /api/ai/chat - Process a chat message (optional dogId: inject that dog's live data as context)
router.post('/chat', async (req, res) => {
    const { message, history, dogId } = req.body;

    // #region agent log
    debugLog({ location: 'aiChatRoutes.ts:chat', message: 'chat_entry', data: { dogId, messageLen: typeof message === 'string' ? message.length : 0 }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H1' });
    // #endregion

    if (!message) {
        return res.status(400).json({ error: 'Message is required' });
    }

    try {
        let dogContext: string | undefined;
        if (dogId != null && Number.isInteger(Number(dogId))) {
            dogContext = await getDogContextForAI(Number(dogId));
            // #region agent log
            debugLog({ location: 'aiChatRoutes.ts:chat', message: 'after_getDogContext', data: { contextLen: dogContext?.length ?? 0 }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H2' });
            // #endregion
        }
        const response = await AIChatService.getChatResponse(message, history || [], dogContext);
        // #region agent log
        debugLog({ location: 'aiChatRoutes.ts:chat', message: 'after_gemini', data: { responseLen: typeof response === 'string' ? response.length : 0 }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H3' });
        // #endregion
        res.json({ response });
    } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        // #region agent log
        debugLog({ location: 'aiChatRoutes.ts:chat', message: 'chat_error', data: { error: errMsg }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H3' });
        // #endregion
        console.error('[POST /api/ai/chat] Error:', err);
        res.status(500).json({ error: 'Failed to process chat request' });
    }
});

export default router;
