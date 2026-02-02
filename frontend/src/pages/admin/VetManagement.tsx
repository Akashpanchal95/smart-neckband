import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { Stethoscope, CheckCircle, XCircle, Mail, Briefcase, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';

interface VetData {
    id: number;
    name: string;
    clinic_name: string;
    license_number: string;
    contact_email: string;
    is_verified: boolean;
    created_at: string;
}

const VetManagement: React.FC = () => {
    const [vets, setVets] = useState<VetData[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        clinic_name: '',
        license_number: '',
        contact_email: ''
    });
    const [submitting, setSubmitting] = useState(false);

    const fetchVets = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get(`${API_BASE_URL}/api/admin/vets`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setVets(res.data);
        } catch (err) {
            toast.error('Failed to load vet list');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchVets();
    }, []);

    const toggleVerify = async (id: number, currentStatus: boolean) => {
        try {
            const token = localStorage.getItem('token');
            await axios.patch(`${API_BASE_URL}/api/admin/vets/${id}/verify`,
                { is_verified: !currentStatus },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            toast.success(currentStatus ? 'Vet verification removed' : 'Vet verified successfully');
            fetchVets();
        } catch (err) {
            toast.error('Failed to update status');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name || !formData.clinic_name || !formData.license_number || !formData.contact_email) {
            toast.error('Please fill in all fields');
            return;
        }

        // Basic email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.contact_email)) {
            toast.error('Please enter a valid email address');
            return;
        }

        setSubmitting(true);
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${API_BASE_URL}/api/admin/vets/register`, formData, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Clinic registered successfully!');
            setFormData({ name: '', clinic_name: '', license_number: '', contact_email: '' });
            setShowForm(false);
            fetchVets();
        } catch (err: any) {
            const errorMessage = err.response?.data?.error || 'Failed to register clinic';
            toast.error(errorMessage);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div>Loading vet network...</div>;

    return (
        <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b', margin: 0 }}>Vet Network</h1>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div style={{ padding: '0.5rem 1rem', backgroundColor: '#e0e7ff', color: '#4338ca', borderRadius: '1rem', fontWeight: 600, fontSize: '0.875rem' }}>
                        {vets.length} Registered Clinics
                    </div>
                    <button
                        onClick={() => setShowForm(!showForm)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.75rem 1.5rem',
                            backgroundColor: '#6366f1',
                            color: 'white',
                            border: 'none',
                            borderRadius: '0.75rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            fontSize: '0.875rem',
                            transition: 'all 0.2s',
                            boxShadow: '0 2px 4px rgba(99, 102, 241, 0.3)'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#4f46e5'}
                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#6366f1'}
                    >
                        <Plus size={18} />
                        {showForm ? 'Cancel' : 'Register Clinic'}
                    </button>
                </div>
            </div>

            {showForm && (
                <div style={{
                    backgroundColor: 'white',
                    borderRadius: '1rem',
                    padding: '2rem',
                    marginBottom: '2rem',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    border: '1px solid #e2e8f0'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1e293b', margin: 0 }}>Register New Clinic</h2>
                        <button
                            onClick={() => {
                                setShowForm(false);
                                setFormData({ name: '', clinic_name: '', license_number: '', contact_email: '' });
                            }}
                            style={{
                                padding: '0.5rem',
                                backgroundColor: 'transparent',
                                border: 'none',
                                cursor: 'pointer',
                                color: '#64748b',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                        >
                            <X size={20} />
                        </button>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#374151' }}>
                                    Veterinarian Name *
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="Dr. John Smith"
                                    required
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        borderRadius: '0.5rem',
                                        border: '1px solid #d1d5db',
                                        fontSize: '0.875rem',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#374151' }}>
                                    Clinic Name *
                                </label>
                                <input
                                    type="text"
                                    value={formData.clinic_name}
                                    onChange={(e) => setFormData({ ...formData, clinic_name: e.target.value })}
                                    placeholder="Happy Paws Veterinary Clinic"
                                    required
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        borderRadius: '0.5rem',
                                        border: '1px solid #d1d5db',
                                        fontSize: '0.875rem',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#374151' }}>
                                    License Number *
                                </label>
                                <input
                                    type="text"
                                    value={formData.license_number}
                                    onChange={(e) => setFormData({ ...formData, license_number: e.target.value })}
                                    placeholder="VET-12345"
                                    required
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        borderRadius: '0.5rem',
                                        border: '1px solid #d1d5db',
                                        fontSize: '0.875rem',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#374151' }}>
                                    Contact Email *
                                </label>
                                <input
                                    type="email"
                                    value={formData.contact_email}
                                    onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                                    placeholder="clinic@example.com"
                                    required
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        borderRadius: '0.5rem',
                                        border: '1px solid #d1d5db',
                                        fontSize: '0.875rem',
                                        boxSizing: 'border-box'
                                    }}
                                />
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowForm(false);
                                    setFormData({ name: '', clinic_name: '', license_number: '', contact_email: '' });
                                }}
                                style={{
                                    padding: '0.75rem 1.5rem',
                                    backgroundColor: '#f3f4f6',
                                    color: '#374151',
                                    border: 'none',
                                    borderRadius: '0.5rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    fontSize: '0.875rem'
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                style={{
                                    padding: '0.75rem 1.5rem',
                                    backgroundColor: submitting ? '#9ca3af' : '#6366f1',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '0.5rem',
                                    fontWeight: 600,
                                    cursor: submitting ? 'not-allowed' : 'pointer',
                                    fontSize: '0.875rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem'
                                }}
                            >
                                {submitting ? 'Registering...' : (
                                    <>
                                        <Plus size={18} />
                                        Register Clinic
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
                gap: '1.5rem'
            }}>
                {vets.map(vet => (
                    <div key={vet.id} style={{
                        backgroundColor: 'white',
                        borderRadius: '1rem',
                        padding: '1.5rem',
                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                        border: '1px solid #e2e8f0',
                        position: 'relative',
                        overflow: 'hidden'
                    }}>
                        {!vet.is_verified && (
                            <div style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '4px',
                                height: '100%',
                                backgroundColor: '#f59e0b'
                            }} />
                        )}

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
                            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                                <div style={{
                                    width: '48px',
                                    height: '48px',
                                    borderRadius: '0.75rem',
                                    backgroundColor: vet.is_verified ? '#f0fdf4' : '#fff7ed',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: vet.is_verified ? '#16a34a' : '#f59e0b'
                                }}>
                                    <Stethoscope size={24} />
                                </div>
                                <div>
                                    <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#1e293b' }}>{vet.name}</h3>
                                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>{vet.clinic_name}</p>
                                </div>
                            </div>
                            <div style={{
                                padding: '0.25rem 0.75rem',
                                borderRadius: '1rem',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                backgroundColor: vet.is_verified ? '#ecfdf5' : '#fff7ed',
                                color: vet.is_verified ? '#059669' : '#9a3412'
                            }}>
                                {vet.is_verified ? 'VERIFIED' : 'PENDING'}
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.9rem', color: '#475569' }}>
                                <Briefcase size={16} /> License: <span style={{ fontWeight: 600 }}>{vet.license_number}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.9rem', color: '#475569' }}>
                                <Mail size={16} /> {vet.contact_email}
                            </div>
                        </div>

                        <button
                            onClick={() => toggleVerify(vet.id, vet.is_verified)}
                            style={{
                                width: '100%',
                                padding: '0.75rem',
                                borderRadius: '0.75rem',
                                border: 'none',
                                backgroundColor: vet.is_verified ? '#fef2f2' : '#6366f1',
                                color: vet.is_verified ? '#ef4444' : 'white',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.5rem',
                                transition: 'all 0.2s'
                            }}
                        >
                            {vet.is_verified ? (
                                <><XCircle size={18} /> Revoke Verification</>
                            ) : (
                                <><CheckCircle size={18} /> Verify License</>
                            )}
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default VetManagement;
