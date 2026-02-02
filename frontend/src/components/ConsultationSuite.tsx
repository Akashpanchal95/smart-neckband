import React, { useState, useEffect } from 'react';
import { X, Mic, MicOff, Video, VideoOff, PhoneOff, Send, Thermometer, Activity, User } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '../config';


interface ConsultationSuiteProps {
    vet: { id: number; name: string; clinic_name: string };
    type: 'chat' | 'audio' | 'video';
    dogId: number;
    onClose: () => void;
}

const ConsultationSuite: React.FC<ConsultationSuiteProps> = ({ vet, type, dogId, onClose }) => {

    const [status, setStatus] = useState<'connecting' | 'active'>('connecting');
    const [messages, setMessages] = useState<{ role: string; text: string }[]>([]);
    const [inputText, setInputText] = useState('');
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOn, setIsVideoOn] = useState(type === 'video');
    const [telemetry, setTelemetry] = useState<{ hr: number | null; temp: number | null }>({ hr: null, temp: null });
    const [appointmentId, setAppointmentId] = useState<number | null>(null);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            onClose();
            return;
        }

        // Start consultation in backend
        axios.post(`${API_BASE_URL}/api/vets/consultations/start`, {
            vet_id: vet.id,
            dog_id: dogId,
            type: type
        }, {
            headers: { Authorization: `Bearer ${token}` }
        })
        .then(res => {
            setAppointmentId(res.data.id);
        })
        .catch(err => {
            console.error('Failed to log consultation:', err);
            // Continue anyway - don't block user
        });

        // Simulate connection delay
        const timer = setTimeout(() => setStatus('active'), 2000);

        // Fetch real-time telemetry
        const fetchTelemetry = async () => {
            try {
                const res = await axios.get(`${API_BASE_URL}/api/vets/consultations/telemetry/${dogId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.data.heart_rate !== null && res.data.temperature !== null) {
                    setTelemetry({
                        hr: res.data.heart_rate,
                        temp: res.data.temperature
                    });
                }
            } catch (err) {
                console.error('Failed to fetch telemetry:', err);
            }
        };

        // Fetch immediately and then every 10 seconds (reduced from 3s to lower server load and memory pressure)
        fetchTelemetry();
        const telInterval = setInterval(fetchTelemetry, 10000);

        return () => {
            clearTimeout(timer);
            clearInterval(telInterval);
        };
    }, [dogId, vet.id, type, onClose]);

    const handleSend = () => {
        if (!inputText.trim()) return;
        setMessages([...messages, { role: 'user', text: inputText }]);
        setInputText('');
        // Simulate vet reply
        setTimeout(() => {
            setMessages(prev => [...prev, { role: 'vet', text: "Thank you for the update. I'm reviewing the live telemetry now." }]);
        }, 1500);
    };

    if (status === 'connecting') {
        return (
            <div style={{
                position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
                backgroundColor: 'rgba(30, 41, 59, 0.95)', zIndex: 9999,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                color: 'white', backdropFilter: 'blur(10px)'
            }}>
                <style>{`
                    @keyframes pulse {
                        0%, 100% { transform: scale(1); opacity: 1; }
                        50% { transform: scale(1.1); opacity: 0.7; }
                    }
                    .pulse-animation {
                        animation: pulse 2s ease-in-out infinite;
                    }
                `}</style>
                <div style={{ position: 'relative' }}>
                    <div className="pulse-animation" style={{
                        width: '120px', height: '120px', borderRadius: '50%',
                        border: '4px solid #6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        backgroundColor: 'rgba(99, 102, 241, 0.1)'
                    }}>
                        <User size={60} color="#6366f1" />
                    </div>
                </div>
                <h2 style={{ marginTop: '2rem', fontSize: '1.5rem', fontWeight: 700 }}>Connecting to {vet.name}...</h2>
                <p style={{ color: '#94a3b8', marginTop: '0.5rem' }}>Initializing secure {type} channel</p>
                <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#6366f1', animation: 'pulse 1.5s ease-in-out infinite' }}></div>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#6366f1', animation: 'pulse 1.5s ease-in-out infinite', animationDelay: '0.3s' }}></div>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#6366f1', animation: 'pulse 1.5s ease-in-out infinite', animationDelay: '0.6s' }}></div>
                </div>
                <button onClick={() => {
                    // Cancel before starting - no need to end consultation
                    onClose();
                }} style={{
                    marginTop: '3rem', padding: '1rem 2.5rem', borderRadius: '2rem',
                    backgroundColor: '#ef4444', color: 'white', border: 'none', fontWeight: 700,
                    cursor: 'pointer', transition: 'all 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#dc2626'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#ef4444'}
                >CANCEL</button>
            </div>
        );
    }

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
            backgroundColor: '#0f172a', zIndex: 9999,
            display: 'flex', flexDirection: 'column', color: 'white',
            overflow: 'hidden'
        }}>
            {/* Header */}
            <div style={{ padding: '1rem 2rem', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ width: '40px', height: '40px', backgroundColor: '#6366f1', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <User size={20} />
                    </div>
                    <div>
                        <h3 style={{ margin: 0, fontSize: '1rem' }}>{vet.name}</h3>
                        <p style={{ margin: 0, fontSize: '0.75rem', color: '#94a3b8' }}>{vet.clinic_name}</p>
                    </div>
                    <div style={{ marginLeft: '1rem', padding: '0.2rem 0.6rem', backgroundColor: '#ef4444', borderRadius: '0.25rem', fontSize: '0.7rem', fontWeight: 800 }}>LIVE</div>
                </div>
                <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
                    <X size={24} />
                </button>
            </div>

            {/* Main Content Area */}
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>
                {/* Visual Area (Video or Placeholder) */}
                <div style={{ 
                    flex: type === 'chat' ? 0.4 : 1, 
                    position: 'relative', 
                    backgroundColor: '#1e293b',
                    minWidth: 0,
                    overflow: 'hidden'
                }}>
                    {type === 'video' && isVideoOn ? (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', color: '#64748b' }}>
                            <video style={{ width: '100%', height: '100%', objectFit: 'cover' }} autoPlay muted loop>
                                <source src="https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExOHY5bXF6ZXZqNXF6NXF6NXF6NXF6NXF6NXF6NXF6NXF6NXF6NXF6JmVwPXYxX2ludGVybmFsX2dpZl9ieV9pZCZjdD1n/3o7TKSjPxyS0o8mqTC/giphy.mp4" type="video/mp4" />
                            </video>
                        </div>
                    ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}>
                            <div style={{ width: '120px', height: '120px', backgroundColor: '#334155', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <User size={64} color="#64748b" />
                            </div>
                            <p style={{ color: '#94a3b8' }}>{type === 'audio' ? 'Audio Session Active' : 'Camera Disabled'}</p>
                        </div>
                    )}

                    {/* Telemetry Overlay */}
                    <div style={{
                        position: 'absolute', bottom: '1.5rem', left: '1.5rem',
                        backgroundColor: 'rgba(15, 23, 42, 0.9)', padding: '1rem 1.25rem', borderRadius: '1rem',
                        backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.15)',
                        display: 'flex', gap: '1.5rem',
                        boxShadow: '0 8px 16px rgba(0,0,0,0.3)',
                        zIndex: 10
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{ 
                                padding: '0.5rem', 
                                borderRadius: '0.5rem', 
                                backgroundColor: 'rgba(248, 113, 113, 0.2)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}>
                                <Activity size={20} color="#f87171" />
                            </div>
                            <div>
                                <p style={{ margin: 0, fontSize: '0.65rem', color: '#94a3b8', fontWeight: 800, letterSpacing: '0.05em' }}>HEART RATE</p>
                                <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'white' }}>
                                    {telemetry.hr !== null ? `${telemetry.hr} BPM` : <span style={{ color: '#64748b' }}>--</span>}
                                </p>
                            </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{ 
                                padding: '0.5rem', 
                                borderRadius: '0.5rem', 
                                backgroundColor: 'rgba(56, 189, 248, 0.2)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}>
                                <Thermometer size={20} color="#38bdf8" />
                            </div>
                            <div>
                                <p style={{ margin: 0, fontSize: '0.65rem', color: '#94a3b8', fontWeight: 800, letterSpacing: '0.05em' }}>TEMPERATURE</p>
                                <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'white' }}>
                                    {telemetry.temp !== null ? `${telemetry.temp.toFixed(1)}°C` : <span style={{ color: '#64748b' }}>--</span>}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Controls Footer */}
                    <div style={{
                        position: 'absolute', bottom: '1.5rem', right: '1.5rem',
                        display: 'flex', gap: '1rem'
                    }}>
                        <button onClick={() => setIsMuted(!isMuted)} style={{
                            width: '50px', height: '50px', borderRadius: '50%', border: 'none',
                            backgroundColor: isMuted ? '#ef4444' : 'rgba(255,255,255,0.1)',
                            color: 'white', cursor: 'pointer', backdropFilter: 'blur(8px)'
                        }}>
                            {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
                        </button>
                        {type === 'video' && (
                            <button onClick={() => setIsVideoOn(!isVideoOn)} style={{
                                width: '50px', height: '50px', borderRadius: '50%', border: 'none',
                                backgroundColor: !isVideoOn ? '#ef4444' : 'rgba(255,255,255,0.1)',
                                color: 'white', cursor: 'pointer', backdropFilter: 'blur(8px)'
                            }}>
                                {isVideoOn ? <Video size={20} /> : <VideoOff size={20} />}
                            </button>
                        )}
                        <button onClick={() => {
                            // End consultation in backend
                            if (appointmentId) {
                                const token = localStorage.getItem('token');
                                axios.post(`${API_BASE_URL}/api/vets/consultations/${appointmentId}/end`, {
                                    notes: `Consultation ended by user`
                                }, {
                                    headers: { Authorization: `Bearer ${token}` }
                                }).catch(err => console.error('Failed to end consultation:', err));
                            }
                            onClose();
                        }} style={{
                            width: '50px', height: '50px', borderRadius: '50%', border: 'none',
                            backgroundColor: '#ef4444', color: 'white', cursor: 'pointer', transform: 'rotate(135deg)'
                        }}>
                            <PhoneOff size={20} />
                        </button>
                    </div>
                </div>

                {/* Chat Panel */}
                <div style={{
                    flex: type === 'chat' ? 0.6 : 0.35,
                    backgroundColor: '#0f172a', borderLeft: '1px solid rgba(255,255,255,0.1)',
                    display: 'flex', flexDirection: 'column',
                    minWidth: 0,
                    overflow: 'hidden'
                }}>
                    <div style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ textAlign: 'center', color: '#64748b', fontSize: '0.75rem', margin: '1rem 0' }}>Chat started with {vet.name}</div>
                        {messages.map((m, i) => (
                            <div key={i} style={{
                                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                                backgroundColor: m.role === 'user' ? '#6366f1' : '#1e293b',
                                padding: '0.75rem 1rem', borderRadius: '1rem',
                                borderTopRightRadius: m.role === 'user' ? '0' : '1rem',
                                borderTopLeftRadius: m.role === 'user' ? '1rem' : '0',
                                maxWidth: '85%', fontSize: '0.9rem'
                            }}>
                                {m.text}
                            </div>
                        ))}
                    </div>
                    <div style={{ padding: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', gap: '0.75rem' }}>
                        <input
                            type="text"
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                            placeholder="Type a message..."
                            style={{
                                flex: 1, backgroundColor: '#1e293b', border: 'none', borderRadius: '0.75rem',
                                padding: '0.75rem 1rem', color: 'white', outline: 'none'
                            }}
                        />
                        <button onClick={handleSend} style={{
                            width: '45px', backgroundColor: '#6366f1', color: 'white', border: 'none',
                            borderRadius: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                        }}>
                            <Send size={18} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ConsultationSuite;
