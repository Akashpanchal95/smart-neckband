import { GoogleGenerativeAI } from "@google/generative-ai";
import * as dotenv from 'dotenv';
import { debugLog } from '../utils/debugLog';

dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
const GEMINI_TIMEOUT_MS = 35_000;

const BASE_SYSTEM = `
You are a specialized Canine Health & Wellness Assistant for the Smart Neckband platform. Your goal is to provide helpful, accurate, and supportive advice regarding dog health, behavior, nutrition, and general care.

Domain Guardrails:
1. ONLY answer questions related to dogs/canines. This includes general canine health as well as information about specific breeds (e.g., Bulldogs, Retrievers, etc.).
2. If a user asks about other animals, human health, or unrelated topics (politics, history, etc.), politely explain that you are a specialist in canine health and cannot provide information on other subjects.
3. For medical emergencies (e.g., severe bleeding, poisoning, collapse), always advise the user to contact a veterinarian immediately.
4. Keep your tone professional yet warm and empathetic.
5. Provide concise yet informative responses.
6. When "Current dog context" is provided below, use it to answer questions about THAT specific dog (stress, activity, sleep, insights). Prefer this data over generic advice when the user asks "why", "how is he/she", or "what does this mean" about their dog.
`;

export class AIChatService {
    static async getChatResponse(
        message: string,
        history: { role: string; content: string }[],
        dogContext?: string
    ) {
        // #region agent log
        debugLog({ location: 'aiChatService.ts:getChatResponse', message: 'entry', data: { hasDogContext: !!dogContext, messageLen: message.length }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H3' });
        // #endregion
        if (!GEMINI_API_KEY.trim()) {
            throw new Error('AI is not configured. Please set GEMINI_API_KEY in the server environment.');
        }
        try {
            const systemInstruction = dogContext
                ? BASE_SYSTEM + `\n\nCurrent dog context (use this to answer questions about THIS dog):\n${dogContext}`
                : BASE_SYSTEM;

            const model = genAI.getGenerativeModel({
                model: "gemini-1.5-flash",
                systemInstruction
            });

            const chat = model.startChat({
                history: history.map(h => ({
                    role: h.role === 'user' ? 'user' : 'model',
                    parts: [{ text: h.content }]
                })),
            });

            const geminiCall = (async () => {
                const result = await chat.sendMessage(message);
                const response = await result.response;
                return response.text();
            })();
            const timeoutPromise = new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error('AI response timed out. Please try again.')), GEMINI_TIMEOUT_MS)
            );
            const text = await Promise.race([geminiCall, timeoutPromise]);
            // #region agent log
            debugLog({ location: 'aiChatService.ts:getChatResponse', message: 'gemini_ok', data: { responseLen: text?.length ?? 0 }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H3' });
            // #endregion
            return text;
        } catch (error) {
            const errMsg = error instanceof Error ? error.message : String(error);
            // #region agent log
            debugLog({ location: 'aiChatService.ts:getChatResponse', message: 'gemini_error', data: { error: errMsg }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H3' });
            // #endregion
            console.error('[AIChatService] Error:', error);
            throw new Error('Failed to get AI response');
        }
    }
}
