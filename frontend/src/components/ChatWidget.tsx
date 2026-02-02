import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Loader2, Dog, Sparkles, Trash2 } from 'lucide-react';
import { useChat } from '../hooks/useChat';

interface ChatWidgetProps {
    selectedDogId?: number | null;
}

const ChatWidget: React.FC<ChatWidgetProps> = ({ selectedDogId = null }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState('');
    const { messages, sendMessage, isLoading, clearChat } = useChat(selectedDogId ?? undefined);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (isOpen) scrollToBottom();
    }, [messages, isOpen]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;
        const currentInput = input;
        setInput('');
        await sendMessage(currentInput);
    };

    return (
        <>
            {/* Floating Chat Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    position: 'fixed',
                    bottom: '2rem',
                    right: '2rem',
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                    color: 'white',
                    border: 'none',
                    boxShadow: '0 10px 25px -5px rgba(99, 102, 241, 0.4), 0 8px 10px -6px rgba(99, 102, 241, 0.1)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000,
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    transform: isOpen ? 'rotate(90deg) scale(0.9)' : 'rotate(0) scale(1)',
                }}
            >
                {isOpen ? <X size={28} /> : <MessageCircle size={28} />}
            </button>

            {/* Chat Window */}
            {isOpen && (
                <div style={{
                    position: 'fixed',
                    bottom: '6rem',
                    right: '2rem',
                    width: '400px',
                    height: '600px',
                    maxHeight: 'calc(100vh - 8rem)',
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    backdropFilter: 'blur(20px)',
                    borderRadius: '2rem',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                    border: '1px solid rgba(99, 102, 241, 0.1)',
                    display: 'flex',
                    flexDirection: 'column',
                    zIndex: 1000,
                    overflow: 'hidden',
                    animation: 'fadeIn 0.2s ease-out',
                }}>
                    {/* Header */}
                    <div style={{
                        padding: '1.5rem',
                        background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{
                                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                                padding: '0.5rem',
                                borderRadius: '0.75rem'
                            }}>
                                <Dog size={24} />
                            </div>
                            <div>
                                <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 800 }}>Paws AI</h3>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', opacity: 0.9 }}>
                                    <Sparkles size={10} /> Online
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={clearChat}
                            style={{
                                background: 'rgba(255, 255, 255, 0.15)',
                                border: 'none',
                                color: 'white',
                                padding: '0.5rem',
                                borderRadius: '0.5rem',
                                cursor: 'pointer'
                            }}
                            title="Clear Chat"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>

                    {/* Messages Area */}
                    <div style={{
                        flex: 1,
                        overflowY: 'auto',
                        padding: '1.5rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem',
                        backgroundColor: '#f8fafc',
                    }}>
                        {messages.length === 0 && (
                            <div style={{
                                textAlign: 'center',
                                paddingTop: '2rem',
                                color: '#64748b'
                            }}>
                                <div style={{ marginBottom: '1rem', opacity: 0.5 }}>
                                    <Dog size={48} style={{ margin: '0 auto' }} />
                                </div>
                                <p style={{ fontSize: '0.9375rem', fontWeight: 600 }}>
                                    Hello! I'm Paws AI. <br />
                                    {selectedDogId
                                        ? "I have this dog's live data—ask why he/she was stressed, how activity or sleep looked, etc.!"
                                        : "Select a dog on the dashboard so I can use their live data, or ask general dog health questions."}
                                </p>
                            </div>
                        )}
                        {messages.map((msg, i) => (
                            <div key={i} style={{
                                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                                maxWidth: '85%',
                                padding: '1rem 1.25rem',
                                borderRadius: msg.role === 'user' ? '1.25rem 1.25rem 0.25rem 1.25rem' : '1.25rem 1.25rem 1.25rem 0.25rem',
                                backgroundColor: msg.role === 'user' ? '#6366f1' : 'white',
                                color: msg.role === 'user' ? 'white' : '#1e293b',
                                boxShadow: msg.role === 'user' ? '0 4px 15px -3px rgba(99, 102, 241, 0.3)' : '0 1px 3px rgba(0,0,0,0.05)',
                                fontSize: '0.9375rem',
                                lineHeight: '1.5',
                                border: msg.role === 'assistant' ? '1px solid #e2e8f0' : 'none',
                            }}>
                                {msg.content}
                            </div>
                        ))}
                        {isLoading && (
                            <div style={{
                                alignSelf: 'flex-start',
                                padding: '1rem',
                                color: '#6366f1',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                            }}>
                                <Loader2 className="spin" size={18} />
                                <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>Paws AI is thinking...</span>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <form onSubmit={handleSend} style={{
                        padding: '1.25rem',
                        backgroundColor: 'white',
                        borderTop: '1px solid #f1f5f9',
                        display: 'flex',
                        gap: '0.75rem',
                        alignItems: 'center',
                    }}>
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Type your question..."
                            style={{
                                flex: 1,
                                padding: '0.75rem 1rem',
                                borderRadius: '1rem',
                                border: '1px solid #e2e8f0',
                                outline: 'none',
                                fontSize: '0.9375rem',
                                transition: 'border-color 0.2s',
                            }}
                            onFocus={(e) => e.target.style.borderColor = '#6366f1'}
                            onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || isLoading}
                            style={{
                                padding: '0.75rem',
                                borderRadius: '0.75rem',
                                backgroundColor: '#6366f1',
                                color: 'white',
                                border: 'none',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                opacity: !input.trim() || isLoading ? 0.5 : 1,
                                transition: 'all 0.2s',
                            }}
                        >
                            <Send size={20} />
                        </button>
                    </form>
                </div>
            )}
        </>
    );
};

export default ChatWidget;
