import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { AreaChart, Area, ResponsiveContainer, YAxis, XAxis, CartesianGrid } from 'recharts';
import { useNavigate } from 'react-router-dom';
import type { DogData } from '../App';
import { Activity, Thermometer, Battery, MapPin, Smartphone, Brain, AlertTriangle, TrendingUp, Sparkles, Info, Dog, Navigation, Clock, Video, Phone, MessageSquare } from 'lucide-react';
import { API_BASE_URL } from '../config';
import MedicalReminders from '../components/MedicalReminders';
import { getUserId } from '../utils/auth';




interface DeviceData {
    device_id: string;
    heart_rate: number;
    temperature: number;
    latitude: number;
    longitude: number;
    activity_type: string;
    battery_level: number;
    timestamp?: string;
}

interface Insight {
    type: 'anomaly' | 'prediction' | 'behavior';
    level: 'low' | 'medium' | 'high';
    message: string;
    timestamp: string;
}

interface BenchmarkData {
    avg_heart_rate: number;
    avg_temperature: number;
    note?: string;
}

interface DashboardProps {
    dogs: DogData[];
    selectedDogId: number | null;
    onDogChange: (id: number) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ dogs, selectedDogId, onDogChange }) => {
    const navigate = useNavigate();
    const [data, setData] = useState<DeviceData[]>([]);
    const [benchmarks, setBenchmarks] = useState<BenchmarkData | null>(null);
    const [insights, setInsights] = useState<Insight[]>([]);
    const [hasFetched, setHasFetched] = useState(false);
    const [consultationHistory, setConsultationHistory] = useState<any[]>([]);
    const [userId, setUserId] = useState<number | null>(null);

    useEffect(() => {
        setUserId(getUserId());
    }, []);


    const selectedDog = dogs.find(d => d.id === selectedDogId);
    const deviceId = selectedDog?.device_id;

    useEffect(() => {
        setHasFetched(false);
        if (!deviceId) {
            setData([]);
            return;
        }

        const fetchData = () => {
            const token = localStorage.getItem('token');
            axios.get(`${API_BASE_URL}/api/devices/${deviceId}/data?limit=30`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            })
                .then(res => {
                    const chartData = Array.isArray(res.data) ? res.data.slice().reverse() : [];
                    setData(chartData);
                    setHasFetched(true);
                })
                .catch(err => {
                    console.error('Error fetching data:', err);
                    setHasFetched(true);
                });
        };

        fetchData();
        // Poll every 60s to reduce server memory pressure (was 30s)
        const interval = setInterval(fetchData, 60000);
        return () => clearInterval(interval);
    }, [deviceId]);

    useEffect(() => {
        if (!selectedDog?.breed) {
            setBenchmarks(null);
            return;
        }

        const fetchBenchmarks = async () => {
            try {
                const token = localStorage.getItem('token');
                const res = await axios.get(`${API_BASE_URL}/api/analytics/benchmarks/${selectedDog.breed}`, {
                    headers: token ? { Authorization: `Bearer ${token}` } : {}
                });
                setBenchmarks(res.data);
            } catch (err) {
                console.error('Error fetching benchmarks:', err);
                setBenchmarks(null);
            }
        };

        fetchBenchmarks();
    }, [selectedDog?.breed]);

    useEffect(() => {
        if (!selectedDogId) {
            setConsultationHistory([]);
            return;
        }

        // Fetch consultation history
        const fetchHistory = async () => {
            try {
                const token = localStorage.getItem('token');
                const res = await axios.get(`${API_BASE_URL}/api/vets/dog/${selectedDogId}/history`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setConsultationHistory(res.data);
            } catch (err) {
                console.error('Error fetching consultation history:', err);
            }
        };
        fetchHistory();
    }, [selectedDogId]);

    useEffect(() => {
        if (!selectedDogId) {
            setInsights([]);
            return;
        }

        const fetchInsights = () => {
            const token = localStorage.getItem('token');
            axios.get(`${API_BASE_URL}/api/dogs/${selectedDogId}/insights`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            })
                .then(res => setInsights(res.data))
                .catch(err => console.error('Error fetching insights:', err));
        };

        fetchInsights();
        // Further reduced refresh interval to prevent memory buildup (every 60 seconds instead of 30)
        const interval = setInterval(fetchInsights, 60000);
        return () => clearInterval(interval);
    }, [selectedDogId]);

    return (
        <div className="app-container">
            <header className="dashboard-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <div className="icon-wrapper" style={{
                        backgroundColor: 'var(--card-bg)',
                        color: 'var(--primary-color)',
                        width: '64px',
                        height: '64px',
                        boxShadow: 'var(--shadow)'
                    }}>
                        <Dog size={36} />
                    </div>
                    <div>
                        <h1 style={{ margin: 0, fontSize: '2.25rem', fontWeight: 800 }}>
                            {selectedDog ? selectedDog.name : 'Select a Dog'}
                        </h1>
                        <p className="stat-label" style={{ fontSize: '1rem' }}>
                            {selectedDog ? `${selectedDog.breed} • Monitoring health in real-time` : 'Please select a pet to view health metrics'}
                        </p>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '2rem', alignItems: 'flex-end' }}>
                    {selectedDogId && (
                        <button
                            onClick={() => navigate(`/trends/${selectedDogId}`)}
                            className="btn-premium"
                            style={{
                                padding: '0.75rem 1.5rem',
                                borderRadius: '1rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.75rem',
                                boxShadow: '0 8px 15px -3px rgba(99, 102, 241, 0.2)'
                            }}
                        >
                            <TrendingUp size={18} /> Analytics & Trends
                        </button>
                    )}
                    {selectedDogId && (
                        <button
                            onClick={() => navigate(`/location/${selectedDogId}`)}
                            className="btn-premium"
                            style={{
                                padding: '0.75rem 1.5rem',
                                borderRadius: '1rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.75rem',
                                boxShadow: '0 8px 15px -3px rgba(16, 185, 129, 0.2)',
                                backgroundColor: '#10B981',
                                backgroundImage: 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
                            }}
                        >
                            <Navigation size={18} /> Track Location
                        </button>
                    )}
                    <div className="selector-group">
                        <label className="stat-label" style={{ fontWeight: 600 }}>Switch Pet</label>
                        <select
                            className="device-selector"
                            style={{ padding: '0.75rem 1.25rem', fontSize: '1rem' }}
                            value={selectedDogId || ''}
                            onChange={(e) => onDogChange(Number(e.target.value))}
                        >
                            {!selectedDogId && <option value="" disabled>Select a Dog</option>}
                            {dogs.map(dog => (
                                <option key={dog.id} value={dog.id}>
                                    {dog.name} ({dog.breed})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </header>

            {!selectedDogId ? (
                <div className="card" style={{ justifyContent: 'center', padding: '6rem', marginTop: '2rem', borderStyle: 'dashed', borderWidth: '2px' }}>
                    <div style={{ textAlign: 'center' }}>
                        <div className="icon-wrapper" style={{ margin: '0 auto 1.5rem', backgroundColor: '#f1f5f9' }}>
                            <Smartphone size={48} className="text-muted" />
                        </div>
                        <h3 style={{ fontSize: '1.5rem' }}>Start Monitoring</h3>
                        <p className="text-muted" style={{ maxWidth: '300px', margin: '0 auto' }}>Choose a pet from the dropdown above to synchronize with their smart neckband.</p>
                    </div>
                </div>
            ) : !deviceId ? (
                <div className="card" style={{ justifyContent: 'center', padding: '6rem', marginTop: '2rem' }}>
                    <div style={{ textAlign: 'center' }}>
                        <div className="icon-wrapper" style={{ margin: '0 auto 1.5rem', backgroundColor: '#fff7ed' }}>
                            <AlertTriangle size={48} style={{ color: '#f97316' }} />
                        </div>
                        <h3 style={{ fontSize: '1.5rem' }}>No Device Linked</h3>
                        <p className="text-muted" style={{ maxWidth: '300px', margin: '0 auto' }}>{selectedDog?.name} does not have an active smart neckband assigned yet.</p>
                    </div>
                </div>
            ) : (
                <>
                    {/* Real-time Stats */}
                    {data.length > 0 ? (
                        <div className="stats-grid" style={{ gap: '2rem', marginBottom: '3rem' }}>
                            <div className="card" style={{ padding: '2rem', position: 'relative' }}>
                                <div className="icon-wrapper icon-red" style={{ width: '56px', height: '56px' }}>
                                    <Activity size={28} />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <p className="stat-label" style={{ fontSize: '1.5rem', fontWeight: 600 }}>Heart Rate</p>
                                    <p className="stat-value" style={{ fontSize: '2.5rem' }}>{data[data.length - 1].heart_rate} <span style={{ fontSize: '1rem', fontWeight: 500 }}>BPM</span></p>
                                </div>
                                {benchmarks && (
                                    <div style={{
                                        position: 'absolute',
                                        top: '1.5rem',
                                        right: '1.5rem',
                                        padding: '0.4rem 0.75rem',
                                        borderRadius: '2rem',
                                        fontSize: '0.75rem',
                                        fontWeight: 700,
                                        backgroundColor: Math.abs(data[data.length - 1].heart_rate - benchmarks.avg_heart_rate) < 15 ? '#f0fdf4' : '#fef2f2',
                                        color: Math.abs(data[data.length - 1].heart_rate - benchmarks.avg_heart_rate) < 15 ? '#16a34a' : '#ef4444',
                                        border: '1px solid currentColor',
                                        opacity: 0.9
                                    }}>
                                        vs. avg {Math.round(benchmarks.avg_heart_rate)}
                                    </div>
                                )}
                            </div>
                            <div className="card" style={{ padding: '2rem', position: 'relative' }}>
                                <div className="icon-wrapper icon-orange" style={{ width: '56px', height: '56px' }}>
                                    <Thermometer size={28} />
                                </div>
                                <div style={{ flex: 1 }}>
                                    <p className="stat-label" style={{ fontSize: '1.5rem', fontWeight: 600 }}>Temperature</p>
                                    <p className="stat-value" style={{ fontSize: '2.5rem' }}>{data[data.length - 1].temperature}<span style={{ fontSize: '1rem', fontWeight: 500 }}>°C</span></p>
                                </div>
                                {benchmarks && (
                                    <div style={{
                                        position: 'absolute',
                                        top: '1.5rem',
                                        right: '1.5rem',
                                        padding: '0.4rem 0.75rem',
                                        borderRadius: '2rem',
                                        fontSize: '0.75rem',
                                        fontWeight: 700,
                                        backgroundColor: Math.abs(data[data.length - 1].temperature - benchmarks.avg_temperature) < 1 ? '#f0fdf4' : '#fef2f2',
                                        color: Math.abs(data[data.length - 1].temperature - benchmarks.avg_temperature) < 1 ? '#16a34a' : '#ef4444',
                                        border: '1px solid currentColor',
                                        opacity: 0.9
                                    }}>
                                        vs. avg {Number(benchmarks.avg_temperature).toFixed(1)}
                                    </div>
                                )}
                            </div>
                            <div className="card" style={{ padding: '2rem' }}>
                                <div className="icon-wrapper icon-green" style={{ width: '56px', height: '56px' }}>
                                    <Battery size={28} />
                                </div>
                                <div>
                                    <p className="stat-label" style={{ fontSize: '1.5rem', fontWeight: 600 }}>Battery</p>
                                    <p className="stat-value" style={{ fontSize: '2.5rem' }}>{data[data.length - 1].battery_level}<span style={{ fontSize: '1rem', fontWeight: 500 }}>%</span></p>
                                </div>
                            </div>
                            <div className="card" style={{ padding: '2rem' }}>
                                <div className="icon-wrapper icon-blue" style={{ width: '56px', height: '56px' }}>
                                    <MapPin size={28} />
                                </div>
                                <div>
                                    <p className="stat-label" style={{ fontSize: '1.5rem', fontWeight: 600 }}>Location</p>
                                    <p className="stat-value" style={{ fontSize: '2rem' }}>
                                        {Number(data[data.length - 1].latitude).toFixed(4)},<br />{Number(data[data.length - 1].longitude).toFixed(4)}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ) : hasFetched ? (
                        <div className="card" style={{ justifyContent: 'center', padding: '6rem', marginBottom: '3rem', borderStyle: 'dashed', borderWidth: '2px', borderColor: 'var(--border-color)' }}>
                            <div style={{ textAlign: 'center' }}>
                                <div className="icon-wrapper" style={{ margin: '0 auto 1.5rem', backgroundColor: '#f1f5f9' }}>
                                    <Activity size={48} className="text-muted" style={{ opacity: 0.5 }} />
                                </div>
                                <h3 style={{ fontSize: '1.5rem', color: 'var(--text-color)' }}>No Data Received</h3>
                                <p className="text-muted" style={{ maxWidth: '400px', margin: '0.5rem auto 0' }}>
                                    The smart neckband ({deviceId}) hasn't transmitted any health metrics yet. Please ensure the device is powered on and active.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="card" style={{ justifyContent: 'center', padding: '6rem', marginBottom: '3rem' }}>
                            <div style={{ textAlign: 'center' }}>
                                <div className="icon-wrapper" style={{ margin: '0 auto 1.5rem', backgroundColor: '#f1f5f9' }}>
                                    <div className="loading-spinner"></div>
                                </div>
                                <p className="text-muted">Synchronizing with neckband...</p>
                            </div>
                        </div>
                    )}

                    {/* Live Analytics Snapshot */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 420px', gap: '2.5rem', marginBottom: '3rem' }}>
                        <div className="card" style={{ flexDirection: 'column', padding: '2rem', borderRadius: '2.5rem', outline: 'none' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem', fontWeight: 800, color: 'var(--primary-color)', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
                                        <Activity size={14} /> NOW WATCHING
                                    </div>
                                    <h3 style={{ margin: 0, fontSize: '2rem', fontWeight: 800, color: '#1e293b' }}>
                                        {selectedDog?.name} <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: '1rem' }}>Heart Rate</span>
                                    </h3>
                                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.875rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                                        Live trend • Last 15 readings
                                    </p>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#16a34a', fontSize: '0.75rem', fontWeight: 700 }}>
                                        <div className="pulse" /> Live
                                    </div>
                                    {data.length > 0 && (
                                        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#6366f1' }}>
                                            {data[data.length - 1].heart_rate} <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)' }}>BPM</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div style={{ width: '100%', height: '180px' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={data.slice(-15)}>
                                        <defs>
                                            <linearGradient id="sparklineColor" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke="#f1f5f9"
                                            vertical={false}
                                        />
                                        <XAxis
                                            dataKey="timestamp"
                                            tickFormatter={(timestamp) => {
                                                const date = new Date(timestamp);
                                                return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                                            }}
                                            stroke="#64748b"
                                            fontSize={12}
                                            fontWeight={700}
                                            tickLine={false}
                                            axisLine={{ stroke: '#e2e8f0', strokeWidth: 2 }}
                                            height={60}
                                            minTickGap={30}
                                            angle={-60}
                                            textAnchor="end"
                                            dy={20}
                                        />
                                        <YAxis
                                            stroke="#64748b"
                                            fontSize={13}
                                            fontWeight={700}
                                            tickLine={false}
                                            axisLine={{ stroke: '#e2e8f0', strokeWidth: 2 }}
                                            width={40}
                                            domain={['dataMin - 5', 'dataMax + 5']}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="heart_rate"
                                            stroke="#6366f1"
                                            strokeWidth={3}
                                            fillOpacity={1}
                                            fill="url(#sparklineColor)"
                                            isAnimationActive={false}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="card" style={{
                            flexDirection: 'column',
                            alignItems: 'flex-start',
                            padding: '2rem',
                            gap: '1.5rem',
                            borderRadius: '2.5rem',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                            backgroundColor: 'white'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--primary-color)' }}>
                                <Brain size={20} />
                                <h2 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 700 }}>AI Health Assistant</h2>
                                <Sparkles size={14} />
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', width: '100%' }}>
                                {!hasFetched ? (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', opacity: 0.5 }}>
                                        <div className="loading-spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }}></div>
                                        <p style={{ margin: 0, fontSize: '0.875rem' }}>Synchronizing...</p>
                                    </div>
                                ) : data.length === 0 ? (
                                    <div style={{
                                        padding: '1.5rem',
                                        borderRadius: '1rem',
                                        backgroundColor: '#f8fafc',
                                        border: '1px dashed #e2e8f0',
                                        textAlign: 'center'
                                    }}>
                                        <Smartphone size={28} className="text-muted" style={{ marginBottom: '0.75rem', opacity: 0.4 }} />
                                        <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: '#64748b' }}>Awaiting First Signal</p>
                                        <p style={{ margin: '0.25rem 0 0', fontSize: '0.8125rem', color: '#94a3b8' }}>Connect the neckband to start AI health monitoring.</p>
                                    </div>
                                ) : insights.length === 0 ? (
                                    <div style={{
                                        padding: '1.5rem',
                                        borderRadius: '1rem',
                                        backgroundColor: '#f0f9ff',
                                        border: '1px solid #e0f2fe',
                                        display: 'flex',
                                        gap: '0.75rem'
                                    }}>
                                        <Info size={20} style={{ color: '#0ea5e9', flexShrink: 0 }} />
                                        <div>
                                            <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: '#0369a1' }}>Learning Patterns</p>
                                            <p style={{ margin: '0.25rem 0 0', fontSize: '0.8125rem', color: '#0ea5e9', lineHeight: '1.4' }}>
                                                The AI needs at least 5 minutes of telemetry to detect anomalies or behavioral changes.
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    insights.map((insight, i) => (
                                        <div key={i} style={{
                                            padding: '1rem',
                                            borderRadius: '0.75rem',
                                            backgroundColor: insight.level === 'high' ? '#fee2e2' : insight.level === 'medium' ? '#ffedd5' : '#f0f9ff',
                                            borderLeft: `4px solid ${insight.level === 'high' ? '#ef4444' : insight.level === 'medium' ? '#f97316' : '#0ea5e9'}`,
                                            display: 'flex',
                                            gap: '0.75rem'
                                        }}>
                                            <div style={{ marginTop: '0.125rem' }}>
                                                {insight.type === 'anomaly' ? <AlertTriangle size={18} color="#ef4444" /> :
                                                    insight.type === 'prediction' ? <TrendingUp size={18} color="#f97316" /> :
                                                        <Sparkles size={18} color="#0ea5e9" />}
                                            </div>
                                            <div>
                                                <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: '#1e293b' }}>
                                                    {insight.type === 'anomaly' ? 'Anomaly Detected' :
                                                        insight.type === 'prediction' ? 'Health Prediction' : 'Behavior Summary'}
                                                </p>
                                                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8125rem', color: '#475569', lineHeight: '1.4' }}>
                                                    {insight.message}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', width: '100%' }}>
                                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Info size={14} /> AI processing active
                                </p>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {selectedDogId && (
                <>


                    {/* Recent Consultations */}
                    {consultationHistory.length > 0 && (
                        <div style={{ marginTop: '2.5rem', marginBottom: '2rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                                <Clock size={20} color="#6366f1" />
                                <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#1e293b' }}>Recent Consultations</h2>
                            </div>
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                                gap: '1rem'
                            }}>
                                {consultationHistory.slice(0, 3).map((appointment: any) => (
                                    <div key={appointment.id} className="card" style={{
                                        padding: '1.25rem',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '0.75rem',
                                        border: '1px solid #e2e8f0'
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <div>
                                                <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: '#1e293b' }}>{appointment.vet_name}</p>
                                                <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: '#64748b' }}>{appointment.clinic_name}</p>
                                            </div>
                                            <div style={{
                                                padding: '0.2rem 0.5rem',
                                                borderRadius: '0.5rem',
                                                fontSize: '0.7rem',
                                                fontWeight: 700,
                                                backgroundColor: appointment.status === 'completed' ? '#ecfdf5' : appointment.status === 'active' ? '#fef3c7' : '#f1f5f9',
                                                color: appointment.status === 'completed' ? '#059669' : appointment.status === 'active' ? '#d97706' : '#64748b'
                                            }}>
                                                {appointment.status?.toUpperCase() || 'SCHEDULED'}
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: '#64748b' }}>
                                            {appointment.consultation_type === 'video' && <Video size={14} />}
                                            {appointment.consultation_type === 'audio' && <Phone size={14} />}
                                            {appointment.consultation_type === 'chat' && <MessageSquare size={14} />}
                                            <span>{appointment.consultation_type ? appointment.consultation_type.toUpperCase() : 'CONSULTATION'}</span>
                                            {appointment.started_at && (
                                                <>
                                                    <span>•</span>
                                                    <span>{new Date(appointment.started_at).toLocaleDateString()}</span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {userId && (
                        <div style={{ marginTop: '2.5rem', marginBottom: '3rem' }}>
                            <MedicalReminders dogId={selectedDogId} userId={userId} />
                        </div>
                    )}
                </>
            )}



        </div>
    );
};


export default Dashboard;
