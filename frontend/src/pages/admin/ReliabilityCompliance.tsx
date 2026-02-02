import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { ShieldCheck, History, HardDrive, Cpu, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';

interface Incident {
    id: number;
    title: string;
    details: string;
    severity: string;
    timestamp: string;
}

const ReliabilityCompliance: React.FC = () => {
    const [incidents, setIncidents] = useState<Incident[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchIncidents = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get(`${API_BASE_URL}/api/admin/reliability/incidents`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setIncidents(res.data);
        } catch (err) {
            toast.error('Failed to load incident history');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchIncidents();
    }, []);

    if (loading) return <div>Auditing system reliability...</div>;

    return (
        <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b', marginBottom: '2rem' }}>Reliability & Compliance</h1>

            {/* SLA Overview */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#64748b', fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem' }}>
                        <ShieldCheck size={18} color="#16a34a" /> SYSTEM UPTIME (30D)
                    </div>
                    <div style={{ fontSize: '2.5rem', fontWeight: 800, color: '#1e293b' }}>99.98%</div>
                    <div style={{ marginTop: '0.5rem', height: '4px', backgroundColor: '#f1f5f9', borderRadius: '2px', overflow: 'hidden' }}>
                        <div style={{ width: '99.98%', height: '100%', backgroundColor: '#16a34a' }} />
                    </div>
                </div>
                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#64748b', fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem' }}>
                        <Cpu size={18} color="#6366f1" /> API LATENCY (P95)
                    </div>
                    <div style={{ fontSize: '2.5rem', fontWeight: 800, color: '#1e293b' }}>142ms</div>
                    <p style={{ margin: '0.5rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>Within SLA threshold (250ms)</p>
                </div>
                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#64748b', fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem' }}>
                        <HardDrive size={18} color="#f59e0b" /> DATA RETENTION
                    </div>
                    <div style={{ fontSize: '2.5rem', fontWeight: 800, color: '#1e293b' }}>90 Days</div>
                    <p style={{ margin: '0.5rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>Custom policy active</p>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
                {/* Incident Log */}
                <div style={{ backgroundColor: 'white', borderRadius: '1rem', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                    <div style={{ padding: '1.5rem', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <History size={20} color="#64748b" />
                        <h3 style={{ margin: 0 }}>Incident Timeline</h3>
                    </div>
                    <div>
                        {incidents.map((incident, idx) => (
                            <div key={incident.id} style={{
                                padding: '1.5rem',
                                borderBottom: idx === incidents.length - 1 ? 'none' : '1px solid #f8fafc',
                                display: 'flex',
                                gap: '1.5rem'
                            }}>
                                <div style={{ minWidth: '100px', fontSize: '0.75rem', color: '#94a3b8', fontWeight: 700 }}>
                                    {new Date(incident.timestamp).toLocaleDateString()}<br />
                                    {new Date(incident.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                                        <span style={{
                                            padding: '0.2rem 0.5rem',
                                            borderRadius: '0.25rem',
                                            fontSize: '0.65rem',
                                            fontWeight: 800,
                                            backgroundColor: incident.severity === 'critical' ? '#fef2f2' : '#fffbeb',
                                            color: incident.severity === 'critical' ? '#ef4444' : '#d97706'
                                        }}>
                                            {incident.severity.toUpperCase()}
                                        </span>
                                        <h4 style={{ margin: 0, color: '#1e293b' }}>{incident.title}</h4>
                                    </div>
                                    <p style={{ margin: 0, fontSize: '0.875rem', color: '#64748b' }}>{incident.details}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Compliance Controls */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div style={{ backgroundColor: '#1e293b', padding: '1.5rem', borderRadius: '1rem', color: 'white' }}>
                        <h3 style={{ marginTop: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <ShieldAlert size={20} color="#fbbf24" /> Compliance Actions
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem' }}>
                            <button style={{
                                width: '100%',
                                padding: '0.75rem',
                                borderRadius: '0.5rem',
                                border: '1px solid rgba(255,255,255,0.1)',
                                backgroundColor: 'rgba(255,255,255,0.05)',
                                color: 'white',
                                textAlign: 'left',
                                fontSize: '0.85rem',
                                cursor: 'pointer'
                            }}>
                                Export GDPR Data Audit Log
                            </button>
                            <button style={{
                                width: '100%',
                                padding: '0.75rem',
                                borderRadius: '0.5rem',
                                border: '1px solid rgba(255,255,255,0.1)',
                                backgroundColor: 'rgba(255,255,255,0.05)',
                                color: 'white',
                                textAlign: 'left',
                                fontSize: '0.85rem',
                                cursor: 'pointer'
                            }}>
                                Trigger PII Scrubbing (Auto)
                            </button>
                            <button style={{
                                width: '100%',
                                padding: '0.75rem',
                                borderRadius: '0.5rem',
                                border: '1px solid #ef4444',
                                backgroundColor: 'transparent',
                                color: '#f87171',
                                textAlign: 'left',
                                fontSize: '0.85rem',
                                cursor: 'pointer'
                            }}>
                                Revoke Consent for Deleted Users
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReliabilityCompliance;
