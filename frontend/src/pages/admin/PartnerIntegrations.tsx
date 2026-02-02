import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { Plus, Trash2, Eye, EyeOff, Shield, Copy } from 'lucide-react';
import toast from 'react-hot-toast';

interface APIKeyData {
    id: number;
    partner_name: string;
    permissions: any;
    created_at: string;
}

const PartnerIntegrations: React.FC = () => {
    const [keys, setKeys] = useState<APIKeyData[]>([]);
    const [partnerName, setPartnerName] = useState('');
    const [newKey, setNewKey] = useState<string | null>(null);
    const [showKey, setShowKey] = useState(false);

    const fetchKeys = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get(`${API_BASE_URL}/api/admin/partners/keys`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setKeys(res.data);
        } catch (err) {
            toast.error('Failed to load API keys');
        }
    };

    useEffect(() => {
        fetchKeys();
    }, []);

    const generateKey = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!partnerName) return;

        try {
            const token = localStorage.getItem('token');
            const res = await axios.post(`${API_BASE_URL}/api/admin/partners/keys`,
                { partner_name: partnerName, permissions: { read: true, dogs: true } },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setNewKey(res.data.api_key);
            setShowKey(true);
            setPartnerName('');
            fetchKeys();
            toast.success('API Key generated successfully');
        } catch (err) {
            toast.error('Failed to generate key');
        }
    };

    const revokeKey = async (id: number) => {
        if (!window.confirm('Are you sure you want to revoke this API key? External integrations using it will break immediately.')) return;

        try {
            const token = localStorage.getItem('token');
            await axios.delete(`${API_BASE_URL}/api/admin/partners/keys/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('API Key revoked');
            fetchKeys();
        } catch (err) {
            toast.error('Failed to revoke key');
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast.success('Copied to clipboard');
    };

    return (
        <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b', marginBottom: '2rem' }}>API Integrations</h1>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
                {/* Creation Form */}
                <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', border: '1px solid #e2e8f0', alignSelf: 'start' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Plus size={20} color="#6366f1" /> Generate Partner Key
                    </h3>
                    <form onSubmit={generateKey}>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#64748b', marginBottom: '0.5rem' }}>
                                Partner Name
                            </label>
                            <input
                                type="text"
                                value={partnerName}
                                onChange={(e) => setPartnerName(e.target.value)}
                                placeholder="e.g. PetSmart, VetClinic NYC"
                                style={{
                                    width: '100%',
                                    padding: '0.75rem',
                                    borderRadius: '0.5rem',
                                    border: '1px solid #e2e8f0',
                                    fontSize: '0.9rem'
                                }}
                            />
                        </div>
                        <button
                            type="submit"
                            style={{
                                width: '100%',
                                padding: '0.75rem',
                                borderRadius: '0.5rem',
                                border: 'none',
                                backgroundColor: '#6366f1',
                                color: 'white',
                                fontWeight: 600,
                                cursor: 'pointer'
                            }}
                        >
                            Generate Key
                        </button>
                    </form>

                    {newKey && (
                        <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '0.75rem' }}>
                            <p style={{ margin: '0 0 0.5rem', fontSize: '0.75rem', color: '#166534', fontWeight: 700 }}>
                                KEY GENERATED (Save this now!)
                            </p>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <input
                                    type={showKey ? "text" : "password"}
                                    value={newKey}
                                    readOnly
                                    style={{ flex: 1, background: 'none', border: 'none', fontSize: '0.85rem', color: '#166534', fontFamily: 'monospace' }}
                                />
                                <button onClick={() => setShowKey(!showKey)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#166534' }}>
                                    {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                                <button onClick={() => copyToClipboard(newKey)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#166534' }}>
                                    <Copy size={16} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Keys List */}
                <div style={{ backgroundColor: 'white', borderRadius: '1rem', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                            <tr>
                                <th style={{ textAlign: 'left', padding: '1rem 1.5rem', fontSize: '0.875rem', color: '#64748b' }}>Partner</th>
                                <th style={{ textAlign: 'left', padding: '1rem 1.5rem', fontSize: '0.875rem', color: '#64748b' }}>Permissions</th>
                                <th style={{ textAlign: 'left', padding: '1rem 1.5rem', fontSize: '0.875rem', color: '#64748b' }}>Created</th>
                                <th style={{ textAlign: 'center', padding: '1rem 1.5rem', fontSize: '0.875rem', color: '#64748b' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {keys.map(key => (
                                <tr key={key.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                    <td style={{ padding: '1rem 1.5rem', fontWeight: 600, color: '#1e293b' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                            <Shield size={18} color="#94a3b8" /> {key.partner_name}
                                        </div>
                                    </td>
                                    <td style={{ padding: '1rem 1.5rem' }}>
                                        <div style={{ display: 'flex', gap: '0.25rem' }}>
                                            {Object.keys(key.permissions).map(p => (
                                                <span key={p} style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', backgroundColor: '#f1f5f9', borderRadius: '0.25rem', color: '#475569' }}>
                                                    {p}
                                                </span>
                                            ))}
                                        </div>
                                    </td>
                                    <td style={{ padding: '1rem 1.5rem', fontSize: '0.875rem', color: '#64748b' }}>
                                        {new Date(key.created_at).toLocaleDateString()}
                                    </td>
                                    <td style={{ padding: '1rem 1.5rem', textAlign: 'center' }}>
                                        <button
                                            onClick={() => revokeKey(key.id)}
                                            style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#ef4444' }}
                                            title="Revoke Access"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default PartnerIntegrations;
