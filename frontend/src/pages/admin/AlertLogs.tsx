import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';

import { AlertTriangle, Clock } from 'lucide-react';

interface Alert {
    id: number;
    dog_name: string;
    type: string;
    severity: 'info' | 'warning' | 'critical';
    message: string;
    timestamp: string;
}

const AlertLogs: React.FC = () => {
    const [alerts, setAlerts] = useState<Alert[]>([]);

    useEffect(() => {
        const fetchAlerts = async () => {
            try {
                const token = localStorage.getItem('token');
                const res = await axios.get(`${API_BASE_URL}/api/admin/alerts`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setAlerts(res.data);
            } catch (err) {
                console.error(err);
            }
        };
        fetchAlerts();
    }, []);

    const getSeverityColor = (severity: string) => {
        switch (severity) {
            case 'critical': return { bg: '#fee2e2', text: '#ef4444', border: '#fca5a5' };
            case 'warning': return { bg: '#ffedd5', text: '#f97316', border: '#fdba74' };
            default: return { bg: '#e0f2fe', text: '#0ea5e9', border: '#7dd3fc' };
        }
    };

    return (
        <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box', overflowX: 'hidden' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b', marginBottom: '2rem' }}>Health Alerts Log</h1>

            <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                width: '100%',
                maxWidth: '100%',
                boxSizing: 'border-box'
            }}>
                {alerts.length === 0 ? (
                    <p style={{ color: '#64748b', fontStyle: 'italic' }}>No alerts recorded yet.</p>
                ) : alerts.map(alert => {
                    const colors = getSeverityColor(alert.severity);
                    return (
                        <div key={alert.id} style={{
                            backgroundColor: 'white',
                            padding: '1.5rem',
                            borderRadius: '1rem',
                            borderLeft: `5px solid ${colors.text}`,
                            boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                        }}>
                            <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                                <div style={{
                                    padding: '0.75rem',
                                    borderRadius: '50%',
                                    backgroundColor: colors.bg,
                                    color: colors.text
                                }}>
                                    <AlertTriangle size={24} />
                                </div>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                                        <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#1e293b' }}>{alert.dog_name}</h3>
                                        <span style={{
                                            textTransform: 'uppercase',
                                            fontSize: '0.7rem',
                                            fontWeight: 800,
                                            padding: '0.2rem 0.5rem',
                                            borderRadius: '0.5rem',
                                            backgroundColor: colors.bg,
                                            color: colors.text
                                        }}>
                                            {alert.severity}
                                        </span>
                                    </div>
                                    <p style={{ margin: 0, color: '#475569' }}>{alert.message}</p>
                                </div>
                            </div>
                            <div style={{ textAlign: 'right', color: '#94a3b8', fontSize: '0.85rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'flex-end', marginBottom: '0.25rem' }}>
                                    <Clock size={16} />
                                    {new Date(alert.timestamp).toLocaleDateString()}
                                </div>
                                <div>{new Date(alert.timestamp).toLocaleTimeString()}</div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default AlertLogs;
