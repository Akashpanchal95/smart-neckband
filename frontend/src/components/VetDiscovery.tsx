import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { Video, Phone, MessageSquare, ShieldCheck, Search } from 'lucide-react';


interface Vet {
    id: number;
    name: string;
    clinic_name: string;
    contact_email: string;
}

interface VetDiscoveryProps {
    onSelect: (vet: Vet, type: 'chat' | 'audio' | 'video') => void;
}

const VetDiscovery: React.FC<VetDiscoveryProps> = ({ onSelect }) => {
    const [vets, setVets] = useState<Vet[]>([]);
    const [filteredVets, setFilteredVets] = useState<Vet[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchVets = async () => {
            try {
                const token = localStorage.getItem('token');
                const res = await axios.get(`${API_BASE_URL}/api/vets/verified`, {
                    headers: token ? { Authorization: `Bearer ${token}` } : {}
                });
                setVets(res.data);
                setFilteredVets(res.data);
            } catch (err) {
                console.error('Failed to load vets:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchVets();
    }, []);

    useEffect(() => {
        if (!searchTerm.trim()) {
            setFilteredVets(vets);
            return;
        }
        const term = searchTerm.toLowerCase();
        setFilteredVets(vets.filter(vet =>
            vet.name.toLowerCase().includes(term) ||
            vet.clinic_name.toLowerCase().includes(term)
        ));
    }, [searchTerm, vets]);

    if (loading) {
        return (
            <div style={{ marginTop: '2.5rem', textAlign: 'center', color: '#64748b' }}>
                Loading verified veterinarians...
            </div>
        );
    }
    if (vets.length === 0) {
        return (
            <div style={{ marginTop: '2.5rem', textAlign: 'center', color: '#64748b' }}>
                No verified veterinarians available at this time.
            </div>
        );
    }

    return (
        <div style={{ marginTop: '2.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginBottom: '1.5rem' }}>
                <span style={{ fontSize: '0.875rem', color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    {vets.length} Verified {vets.length === 1 ? 'Partner' : 'Partners'} <ShieldCheck size={14} color="#10b981" />
                </span>
            </div>

            {/* Search Bar */}
            <div style={{ marginBottom: '1.5rem', position: 'relative' }}>
                <Search size={20} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input
                    type="text"
                    placeholder="Search by vet name or clinic..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{
                        width: '100%',
                        padding: '0.75rem 1rem 0.75rem 3rem',
                        borderRadius: '1rem',
                        border: '1px solid #e2e8f0',
                        fontSize: '0.9rem',
                        outline: 'none',
                        transition: 'border-color 0.2s',
                        boxSizing: 'border-box'
                    }}
                    onFocus={(e) => e.currentTarget.style.borderColor = '#6366f1'}
                    onBlur={(e) => e.currentTarget.style.borderColor = '#e2e8f0'}
                />
            </div>

            {filteredVets.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                    <p style={{ margin: 0, fontSize: '1rem' }}>No veterinarians found matching "{searchTerm}"</p>
                    <p style={{ margin: '0.5rem 0 0', fontSize: '0.875rem' }}>Try a different search term</p>
                </div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                    gap: '1.5rem'
                }}>
                    {filteredVets.map(vet => (
                        <div key={vet.id} className="card" style={{
                            padding: '1.5rem',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '1.25rem',
                            transition: 'all 0.2s',
                            cursor: 'default',
                            border: '1px solid #e2e8f0'
                        }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-4px)';
                                e.currentTarget.style.boxShadow = '0 8px 16px -4px rgba(0,0,0,0.1)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0,0,0,0.05)';
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div style={{ flex: 1 }}>
                                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#1e293b' }}>{vet.clinic_name}</h3>
                                    <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>{vet.name}</p>
                                </div>
                                <div style={{
                                    fontSize: '0.7rem',
                                    fontWeight: 800,
                                    color: '#10b981',
                                    backgroundColor: '#ecfdf5',
                                    padding: '0.25rem 0.75rem',
                                    borderRadius: '1rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.25rem',
                                    whiteSpace: 'nowrap'
                                }}>
                                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10b981' }}></div>
                                    ONLINE
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: '0.75rem' }}>
                                <button
                                    onClick={() => onSelect(vet, 'chat')}
                                    style={{
                                        flex: 1,
                                        padding: '0.6rem',
                                        borderRadius: '0.75rem',
                                        border: 'none',
                                        backgroundColor: '#f8fafc',
                                        color: '#6366f1',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        gap: '0.4rem',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s'
                                    }}
                                    onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#e0e7ff')}
                                    onMouseOut={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                                >
                                    <MessageSquare size={18} />
                                    <span style={{ fontSize: '0.7rem', fontWeight: 700 }}>CHAT</span>
                                </button>
                                <button
                                    onClick={() => onSelect(vet, 'audio')}
                                    style={{
                                        flex: 1,
                                        padding: '0.6rem',
                                        borderRadius: '0.75rem',
                                        border: 'none',
                                        backgroundColor: '#f8fafc',
                                        color: '#6366f1',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        gap: '0.4rem',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s'
                                    }}
                                    onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#e0e7ff')}
                                    onMouseOut={(e) => (e.currentTarget.style.backgroundColor = '#f8fafc')}
                                >
                                    <Phone size={18} />
                                    <span style={{ fontSize: '0.7rem', fontWeight: 700 }}>AUDIO</span>
                                </button>
                                <button
                                    onClick={() => onSelect(vet, 'video')}
                                    style={{
                                        flex: 1,
                                        padding: '0.6rem',
                                        borderRadius: '0.75rem',
                                        border: 'none',
                                        backgroundColor: '#6366f1',
                                        color: 'white',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        gap: '0.4rem',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s'
                                    }}
                                    onMouseOver={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
                                    onMouseOut={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
                                >
                                    <Video size={18} />
                                    <span style={{ fontSize: '0.7rem', fontWeight: 700 }}>VIDEO</span>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default VetDiscovery;
