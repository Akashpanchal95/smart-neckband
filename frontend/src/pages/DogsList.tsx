import React, { useState, useEffect, useCallback } from 'react';
import { Dog, Smartphone, Edit2, Check, X, Loader2, Trash2, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '../config';

import toast from 'react-hot-toast';
import type { DogData } from '../App';

interface DogsListProps {
    onUpdate?: () => void;
}

const DEFAULT_PAGE_SIZE = 20;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

const DogsList: React.FC<DogsListProps> = ({ onUpdate }) => {
    const [dogs, setDogs] = useState<DogData[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
    const [totalPages, setTotalPages] = useState(1);
    const [search, setSearch] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [loading, setLoading] = useState(true);

    const [editingId, setEditingId] = useState<number | null>(null);
    const [editName, setEditName] = useState('');
    const [editBreed, setEditBreed] = useState('');
    const [editDeviceId, setEditDeviceId] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [dogToDelete, setDogToDelete] = useState<{ id: number; name: string } | null>(null);

    const fetchDogs = useCallback(async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get(`${API_BASE_URL}/api/dogs`, {
                params: { page, limit, search: search || undefined },
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = res.data;
            setDogs(data.dogs ?? []);
            setTotal(data.total ?? 0);
            setPage(data.page ?? 1);
            setTotalPages(data.totalPages ?? 1);
        } catch (err) {
            console.error('Error fetching dogs:', err);
            toast.error('Failed to load dogs');
            setDogs([]);
        } finally {
            setLoading(false);
        }
    }, [page, limit, search]);

    useEffect(() => {
        fetchDogs();
    }, [fetchDogs]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setSearch(searchInput.trim());
        setPage(1);
    };

    const startEdit = (dog: DogData) => {
        setEditingId(dog.id);
        setEditName(dog.name);
        setEditBreed(dog.breed);
        setEditDeviceId(dog.device_id || '');
    };

    const cancelEdit = () => {
        setEditingId(null);
        setIsSaving(false);
    };

    const handleUpdate = async (id: number) => {
        if (!editName.trim() || !editBreed.trim()) return;

        setIsSaving(true);
        try {
            await axios.put(`${API_BASE_URL}/api/dogs/${id}`, {
                name: editName,
                breed: editBreed,
                device_id: editDeviceId.trim() || null
            });
            toast.success(`${editName}'s details updated!`);
            setEditingId(null);
            fetchDogs();
            onUpdate?.();
        } catch (err: any) {
            console.error('Error updating dog:', err);
            const errorMsg = err.response?.data?.error || 'Failed to update dog details.';
            toast.error(errorMsg);
        } finally {
            setIsSaving(false);
        }
    };

    const confirmDelete = async () => {
        if (!dogToDelete) return;

        const { id, name } = dogToDelete;
        try {
            await axios.delete(`${API_BASE_URL}/api/dogs/${id}`);
            toast.success(`${name} has been removed.`);
            setDogToDelete(null);
            fetchDogs();
            onUpdate?.();
        } catch (err) {
            console.error('Error deleting dog:', err);
            toast.error('Failed to delete pet. Please try again.');
        } finally {
            setDogToDelete(null);
        }
    };

    const from = total === 0 ? 0 : (page - 1) * limit + 1;
    const to = Math.min(page * limit, total);

    return (
        <div className="app-container">
            <header style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem' }}>
                <h1 style={{ margin: 0, fontSize: '2.5rem', fontWeight: 800 }}>Manage Your Pack</h1>
                <p style={{ margin: '0.5rem 0 0', color: 'var(--text-muted)', fontSize: '1rem' }}>
                    {total > 0 ? `Showing ${from}–${to} of ${total} dogs` : 'No dogs yet. Add one from Register.'}
                </p>
            </header>

            {/* Search and page size */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem', alignItems: 'center' }}>
                <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}>
                    <div style={{ position: 'relative', minWidth: '200px', maxWidth: '320px', width: '100%', flex: '1 1 200px' }}>
                        <Search size={20} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                        <input
                            type="text"
                            className="input-premium"
                            placeholder="Search by name or breed..."
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            style={{ paddingLeft: '2.5rem', width: '100%', minWidth: 0, boxSizing: 'border-box' }}
                        />
                    </div>
                    <button type="submit" className="nav-link-btn active" style={{ padding: '0.625rem 1.25rem', flexShrink: 0 }}>
                        Search
                    </button>
                </form>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                    <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Per page:</label>
                    <select
                        value={limit}
                        onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                        style={{ padding: '0.5rem 0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)', fontSize: '0.875rem' }}
                    >
                        {PAGE_SIZE_OPTIONS.map(n => (
                            <option key={n} value={n}>{n}</option>
                        ))}
                    </select>
                </div>
            </div>

            {loading ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    <Loader2 size={32} className="spin" /> Loading...
                </div>
            ) : (
                <>
                    <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '2rem' }}>
                        {dogs.map(dog => {
                            const isEditing = editingId === dog.id;

                            return (
                                <div key={dog.id} className="card" style={{
                                    flexDirection: 'column',
                                    alignItems: 'flex-start',
                                    gap: '1.25rem',
                                    padding: '2rem',
                                    position: 'relative',
                                    border: isEditing ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                                    boxShadow: isEditing ? 'var(--shadow-lg)' : 'var(--shadow)'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', width: '100%' }}>
                                        <div className="icon-wrapper" style={{
                                            backgroundColor: isEditing ? 'var(--primary-color)' : 'var(--bg-color)',
                                            color: isEditing ? 'white' : 'var(--primary-color)',
                                            transition: 'all 0.3s ease'
                                        }}>
                                            <Dog size={24} />
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            {isEditing ? (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                                    <input
                                                        className="input-premium"
                                                        style={{ padding: '0.5rem 0.75rem', fontSize: '1rem', borderRadius: '0.5rem' }}
                                                        placeholder="Pet Name"
                                                        value={editName}
                                                        onChange={(e) => setEditName(e.target.value)}
                                                        autoFocus
                                                    />
                                                    <input
                                                        className="input-premium"
                                                        style={{ padding: '0.5rem 0.75rem', fontSize: '0.875rem', borderRadius: '0.5rem' }}
                                                        placeholder="Breed"
                                                        value={editBreed}
                                                        onChange={(e) => setEditBreed(e.target.value)}
                                                    />
                                                    <input
                                                        className="input-premium"
                                                        style={{ padding: '0.5rem 0.75rem', fontSize: '0.8125rem', borderRadius: '0.5rem', color: 'var(--primary-color)', fontWeight: 600 }}
                                                        placeholder="Device ID (Optional)"
                                                        value={editDeviceId}
                                                        onChange={(e) => setEditDeviceId(e.target.value)}
                                                    />
                                                </div>
                                            ) : (
                                                <>
                                                    <h3 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700 }}>{dog.name}</h3>
                                                    <p className="stat-label" style={{ fontSize: '1rem' }}>{dog.breed}</p>
                                                </>
                                            )}
                                        </div>

                                        <div style={{ display: 'flex', gap: '0.75rem', marginLeft: '1.5rem', alignSelf: 'center' }}>
                                            {isEditing ? (
                                                <>
                                                    <button
                                                        onClick={() => handleUpdate(dog.id)}
                                                        disabled={isSaving}
                                                        className="nav-link-btn active"
                                                        style={{
                                                            padding: '0.625rem',
                                                            borderRadius: '0.75rem',
                                                            backgroundColor: 'rgba(99, 102, 241, 0.1)',
                                                            color: 'var(--primary-color)',
                                                            border: '1px solid rgba(99, 102, 241, 0.2)'
                                                        }}
                                                        title="Save Changes"
                                                    >
                                                        {isSaving ? <Loader2 size={20} className="spin" /> : <Check size={20} />}
                                                    </button>
                                                    <button
                                                        onClick={cancelEdit}
                                                        disabled={isSaving}
                                                        className="nav-link-btn"
                                                        style={{
                                                            padding: '0.625rem',
                                                            borderRadius: '0.75rem',
                                                            backgroundColor: 'rgba(239, 68, 68, 0.05)',
                                                            color: 'var(--danger)',
                                                            border: '1px solid rgba(239, 68, 68, 0.1)'
                                                        }}
                                                        title="Cancel"
                                                    >
                                                        <X size={20} />
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button
                                                        onClick={() => startEdit(dog)}
                                                        className="nav-link-btn"
                                                        style={{ padding: '0.5rem', borderRadius: '0.5rem' }}
                                                        title="Edit Pet"
                                                    >
                                                        <Edit2 size={20} />
                                                    </button>
                                                    <button
                                                        onClick={() => setDogToDelete({ id: dog.id, name: dog.name })}
                                                        className="nav-link-btn"
                                                        style={{ padding: '0.5rem', borderRadius: '0.5rem', color: '#ef4444' }}
                                                        title="Remove Pet"
                                                    >
                                                        <Trash2 size={20} />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {!isEditing && (
                                        <div style={{
                                            width: '100%',
                                            marginTop: '0.5rem',
                                            paddingTop: '1rem',
                                            borderTop: '1px solid var(--border-color)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.75rem'
                                        }}>
                                            <Smartphone size={18} className="text-muted" />
                                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.05em' }}>
                                                    Assigned Device
                                                </span>
                                                <span style={{ fontSize: '1rem', fontWeight: 600, color: dog.device_id ? 'var(--primary-color)' : 'var(--text-muted)' }}>
                                                    {dog.device_id || 'unassigned'}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {dogs.length === 0 && !loading && (
                        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)', fontSize: '1.125rem' }}>
                            {search ? 'No dogs match your search.' : 'No dogs yet. Register one from the Register page.'}
                        </div>
                    )}

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)' }}>
                            <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                                Page {page} of {totalPages}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <button
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    disabled={page <= 1}
                                    className="nav-link-btn"
                                    style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                                >
                                    <ChevronLeft size={18} /> Prev
                                </button>
                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                    let p: number;
                                    if (totalPages <= 5) p = i + 1;
                                    else if (page <= 3) p = i + 1;
                                    else if (page >= totalPages - 2) p = totalPages - 4 + i;
                                    else p = page - 2 + i;
                                    return (
                                        <button
                                            key={p}
                                            onClick={() => setPage(p)}
                                            className={page === p ? 'nav-link-btn active' : 'nav-link-btn'}
                                            style={{ padding: '0.5rem 0.75rem', minWidth: '2.5rem' }}
                                        >
                                            {p}
                                        </button>
                                    );
                                })}
                                <button
                                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                    disabled={page >= totalPages}
                                    className="nav-link-btn"
                                    style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                                >
                                    Next <ChevronRight size={18} />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Deletion Modal */}
            {dogToDelete && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(15, 23, 42, 0.4)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 2000,
                    animation: 'fadeIn 0.2s ease-out'
                }}>
                    <div className="card" style={{
                        flexDirection: 'column',
                        padding: '3rem',
                        maxWidth: '450px',
                        textAlign: 'center',
                        gap: '2rem',
                        borderRadius: '2rem',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        backgroundColor: 'white'
                    }}>
                        <div className="icon-wrapper icon-red" style={{ margin: '0 auto', width: '80px', height: '80px' }}>
                            <Trash2 size={32} />
                        </div>

                        <div>
                            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '1rem', color: '#1e293b' }}>Confirm Deletion</h2>
                            <p style={{ color: '#64748b', lineHeight: 1.6, margin: 0, fontSize: '1.0625rem' }}>
                                Are you sure you want to delete <strong>{dogToDelete.name}</strong>? All health history for this pet will be permanently removed.
                            </p>
                        </div>

                        <div style={{ display: 'flex', gap: '1rem', width: '100%' }}>
                            <button
                                onClick={() => setDogToDelete(null)}
                                className="nav-link-btn"
                                style={{
                                    flex: 1,
                                    justifyContent: 'center',
                                    padding: '1rem',
                                    borderRadius: '1.25rem',
                                    backgroundColor: '#f1f5f9',
                                    color: '#475569',
                                    fontSize: '1rem'
                                }}
                            >
                                Keep Pet
                            </button>
                            <button
                                onClick={confirmDelete}
                                className="btn-premium"
                                style={{
                                    flex: 1,
                                    padding: '1rem',
                                    borderRadius: '1.25rem',
                                    backgroundColor: '#ef4444',
                                    backgroundImage: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                                    fontSize: '1rem',
                                    boxShadow: '0 10px 15px -3px rgba(239, 68, 68, 0.25)'
                                }}
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DogsList;
