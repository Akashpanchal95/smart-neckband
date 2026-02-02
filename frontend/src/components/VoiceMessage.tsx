import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { Mic, Play, Send, Clock, CheckCircle, XCircle, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';

interface VoiceMessage {
    id: number;
    status: 'pending' | 'sent' | 'delivered' | 'played' | 'failed';
    duration_seconds: number;
    audio_base64?: string;
    created_at: string;
    error_message?: string;
}

interface VoiceMessageProps {
    dogId: number;
    userId: number;
}

const VoiceMessage: React.FC<VoiceMessageProps> = ({ dogId, userId }) => {
    const [isRecording, setIsRecording] = useState(false);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const [history, setHistory] = useState<VoiceMessage[]>([]);
    const [sending, setSending] = useState(false);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);

    useEffect(() => {
        if (!dogId) return;
        fetchHistory();
        const interval = setInterval(fetchHistory, 30000); // Update every 30 seconds (reduced from 10 seconds)
        return () => clearInterval(interval);
    }, [dogId]);

    const fetchHistory = () => {
        const token = localStorage.getItem('token');
        axios.get(`${API_BASE_URL}/api/voice/dog/${dogId}/history?limit=10`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(res => setHistory(res.data))
            .catch(err => {
                console.error('Error fetching voice history:', err);
                setHistory([]);
            });
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = () => {
                const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                setAudioBlob(blob);
                setAudioUrl(URL.createObjectURL(blob));
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            setIsRecording(true);
            toast.success('Recording started');
        } catch (err) {
            toast.error('Failed to access microphone');
            console.error('Error accessing microphone:', err);
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            toast.success('Recording stopped');
        }
    };

    const sendMessage = async () => {
        if (!audioBlob || !dogId || !userId) {
            toast.error('Please record a message first');
            return;
        }

        // Check duration (max 30 seconds)
        const duration = audioBlob.size / 16000; // Rough estimate
        if (duration > 30) {
            toast.error('Message too long (max 30 seconds)');
            return;
        }

        setSending(true);
        try {
            const token = localStorage.getItem('token');
            // Convert blob to base64
            const reader = new FileReader();
            reader.onloadend = async () => {
                try {
                    const base64Audio = (reader.result as string).split(',')[1];

                    await axios.post(`${API_BASE_URL}/api/voice/send`, {
                        dogId,
                        userId,
                        audioData: {
                            base64: base64Audio,
                            durationSeconds: Math.round(duration),
                            fileSizeBytes: audioBlob.size,
                            format: 'webm'
                        }
                    }, {
                        headers: { Authorization: `Bearer ${token}` }
                    });

                    toast.success('Voice message sent!');
                    setAudioBlob(null);
                    setAudioUrl(null);
                    fetchHistory();
                } catch (err: any) {
                    toast.error(err.response?.data?.error || 'Failed to send message');
                } finally {
                    setSending(false);
                }
            };
            reader.onerror = () => {
                toast.error('Failed to read audio file');
                setSending(false);
            };
            reader.readAsDataURL(audioBlob);
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to send message');
            setSending(false);
        }
    };

    const retryMessage = async (messageId: number) => {
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${API_BASE_URL}/api/voice/${messageId}/retry`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Message retried');
            fetchHistory();
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to retry message');
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'played': return '#10b981';
            case 'delivered': return '#3b82f6';
            case 'sent': return '#f59e0b';
            case 'failed': return '#ef4444';
            default: return '#6b7280';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'played': return <CheckCircle size={16} />;
            case 'delivered': return <CheckCircle size={16} />;
            case 'sent': return <Clock size={16} />;
            case 'failed': return <XCircle size={16} />;
            default: return <Clock size={16} />;
        }
    };

    return (
        <div style={{
            backgroundColor: 'white',
            borderRadius: '1rem',
            padding: '1.5rem',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            marginBottom: '1.5rem'
        }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b', margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Mic size={20} />
                Voice Message to Neckband
            </h3>

            <div style={{
                padding: '1rem',
                backgroundColor: '#f8fafc',
                borderRadius: '0.75rem',
                marginBottom: '1rem'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                    {!isRecording && !audioUrl && (
                        <button
                            onClick={startRecording}
                            style={{
                                padding: '1rem',
                                backgroundColor: '#ef4444',
                                color: 'white',
                                border: 'none',
                                borderRadius: '50%',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: '64px',
                                height: '64px'
                            }}
                        >
                            <Mic size={24} />
                        </button>
                    )}

                    {isRecording && (
                        <button
                            onClick={stopRecording}
                            style={{
                                padding: '1rem',
                                backgroundColor: '#ef4444',
                                color: 'white',
                                border: 'none',
                                borderRadius: '50%',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: '64px',
                                height: '64px',
                                animation: 'pulse 1s infinite'
                            }}
                        >
                            <div style={{ width: '24px', height: '24px', backgroundColor: 'white', borderRadius: '4px' }} />
                        </button>
                    )}

                    {audioUrl && !isRecording && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1 }}>
                            <audio src={audioUrl} controls style={{ flex: 1, height: '40px' }} />
                            <button
                                onClick={sendMessage}
                                disabled={sending}
                                style={{
                                    padding: '0.75rem 1.5rem',
                                    backgroundColor: '#6366f1',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '0.5rem',
                                    fontSize: '0.875rem',
                                    fontWeight: 600,
                                    cursor: sending ? 'not-allowed' : 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    opacity: sending ? 0.6 : 1
                                }}
                            >
                                <Send size={16} />
                                {sending ? 'Sending...' : 'Send'}
                            </button>
                        </div>
                    )}

                    {isRecording && (
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.25rem' }}>Recording...</div>
                            <div style={{ fontSize: '0.75rem', color: '#ef4444' }}>Click the button again to stop</div>
                        </div>
                    )}
                </div>

                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    Record a message (max 30 seconds) to send to your dog's neckband device
                </div>
            </div>

            {history.length > 0 && (
                <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#475569', marginBottom: '0.75rem' }}>Recent Messages</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {history.map((message) => (
                            <div
                                key={message.id}
                                style={{
                                    padding: '0.75rem',
                                    backgroundColor: '#f8fafc',
                                    borderRadius: '0.5rem',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <div style={{ color: getStatusColor(message.status) }}>
                                        {getStatusIcon(message.status)}
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1e293b' }}>
                                            {message.duration_seconds}s message
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                            {new Date(message.created_at).toLocaleString()}
                                        </div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <div style={{
                                        padding: '0.25rem 0.5rem',
                                        borderRadius: '1rem',
                                        fontSize: '0.75rem',
                                        fontWeight: 600,
                                        backgroundColor: `${getStatusColor(message.status)}20`,
                                        color: getStatusColor(message.status),
                                        textTransform: 'uppercase'
                                    }}>
                                        {message.status}
                                    </div>
                                    {message.audio_base64 && (
                                        <button
                                            onClick={() => {
                                                const audio = new Audio(`data:audio/webm;base64,${message.audio_base64}`);
                                                audio.play();
                                            }}
                                            style={{
                                                padding: '0.25rem 0.5rem',
                                                backgroundColor: '#f3f4f6',
                                                border: 'none',
                                                borderRadius: '0.25rem',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '0.25rem',
                                                color: '#6366f1'
                                            }}
                                            title="Play Message"
                                        >
                                            <Play size={12} fill="currentColor" />
                                            Replay
                                        </button>
                                    )}
                                    {message.status === 'failed' && (
                                        <button
                                            onClick={() => retryMessage(message.id)}
                                            style={{
                                                padding: '0.25rem 0.5rem',
                                                backgroundColor: '#f3f4f6',
                                                border: 'none',
                                                borderRadius: '0.25rem',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '0.25rem'
                                            }}
                                        >
                                            <RotateCcw size={12} />
                                            Retry
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default VoiceMessage;
