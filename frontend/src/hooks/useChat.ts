import { useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';


export interface Message {
    role: 'user' | 'assistant';
    content: string;
}

export const useChat = (dogId?: number) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const sendMessage = async (content: string) => {
        if (!content.trim()) return;

        const newUserMessage: Message = { role: 'user', content };
        setMessages(prev => [...prev, newUserMessage]);
        setIsLoading(true);

        try {
            const res = await axios.post(
                `${API_BASE_URL}/api/ai/chat`,
                {
                    message: content,
                    history: messages,
                    ...(dogId != null ? { dogId } : {})
                },
                { timeout: 50_000 }
            );

            const assistantMessage: Message = {
                role: 'assistant',
                content: res.data.response
            };
            setMessages(prev => [...prev, assistantMessage]);
        } catch (error) {
            console.error('[useChat] Error:', error);
            const errorMessage: Message = {
                role: 'assistant',
                content: "I'm sorry, I'm having trouble connecting right now. Please try again in a moment."
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const clearChat = () => {
        setMessages([]);
    };

    return { messages, sendMessage, isLoading, clearChat };
};
