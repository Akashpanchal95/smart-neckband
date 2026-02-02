import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { Calendar, Clock, CheckCircle, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';

interface MedicalReminder {
    id: number;
    dog_id: number;
    reminder_type: 'vaccination' | 'injection' | 'medication' | 'checkup' | 'other';
    title: string;
    description?: string;
    scheduled_date: string;
    is_completed: boolean;
    snooze_count: number;
    snooze_until?: string;
}

interface ReminderTemplate {
    id: string;
    type: MedicalReminder['reminder_type'];
    title: string;
    description: string;
    default_interval_days: number;
}

interface MedicalRemindersProps {
    dogId: number;
    userId: number;
}

const MedicalReminders: React.FC<MedicalRemindersProps> = ({ dogId, userId }) => {
    const [reminders, setReminders] = useState<MedicalReminder[]>([]);
    const [templates, setTemplates] = useState<ReminderTemplate[]>([]);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState<'template' | 'custom'>('template');

    // Custom form state
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [scheduledDate, setScheduledDate] = useState('');
    const [scheduledTime, setScheduledTime] = useState('');
    const [reminderType, setReminderType] = useState<MedicalReminder['reminder_type']>('other');

    const fetchReminders = () => {
        const token = localStorage.getItem('token');
        const headers = { Authorization: `Bearer ${token}` };

        axios.get(`${API_BASE_URL}/api/reminders/dog/${dogId}`, { headers })
            .then(res => setReminders(res.data))
            .catch(err => {
                console.error('Error fetching reminders:', err);
                setReminders([]);
            });
    };

    useEffect(() => {
        if (!dogId) return;

        const token = localStorage.getItem('token');
        const headers = { Authorization: `Bearer ${token}` };

        fetchReminders();
        axios.get(`${API_BASE_URL}/api/reminders/templates`, { headers })
            .then(res => setTemplates(res.data))
            .catch(err => {
                console.error('Error fetching templates:', err);
                setTemplates([]);
            });
    }, [dogId]);

    const completeReminder = async (id: number) => {
        try {
            const token = localStorage.getItem('token');
            await axios.patch(`${API_BASE_URL}/api/reminders/${id}/complete`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Reminder marked as completed');
            fetchReminders();
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to complete reminder');
        }
    };

    const snoozeReminder = async (id: number, hours: number = 24) => {
        try {
            const token = localStorage.getItem('token');
            await axios.patch(`${API_BASE_URL}/api/reminders/${id}/snooze`, { hours }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Reminder snoozed');
            fetchReminders();
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to snooze reminder');
        }
    };

    const handleCreateCustomReminder = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title || !scheduledDate || !scheduledTime) {
            toast.error('Please fill in title, date and time');
            return;
        }

        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const fullScheduledDate = new Date(`${scheduledDate}T${scheduledTime}`);

            await axios.post(`${API_BASE_URL}/api/reminders`, {
                dogId,
                userId,
                reminderType,
                title,
                description,
                scheduledDate: fullScheduledDate.toISOString(),
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            toast.success('Custom reminder created');
            setShowForm(false);
            // Reset form
            setTitle('');
            setDescription('');
            setScheduledDate('');
            setScheduledTime('');
            fetchReminders();
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to create reminder');
        } finally {
            setLoading(false);
        }
    };


    const getReminderColor = (type: string) => {
        const colors: Record<string, string> = {
            'vaccination': '#3b82f6',
            'injection': '#8b5cf6',
            'medication': '#10b981',
            'checkup': '#f59e0b',
            'other': '#6b7280'
        };
        return colors[type] || '#6b7280';
    };

    const isDue = (scheduledDate: string) => {
        return new Date(scheduledDate) <= new Date();
    };

    const isUpcoming = (scheduledDate: string) => {
        const date = new Date(scheduledDate);
        const now = new Date();
        const daysDiff = (date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
        return daysDiff > 0 && daysDiff <= 7;
    };

    return (
        <div style={{
            backgroundColor: 'white',
            borderRadius: '1.5rem',
            padding: '2rem',
            boxShadow: 'var(--shadow)',
            marginBottom: '2rem',
            border: '1px solid var(--border-color)'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1e293b', margin: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Calendar size={24} color="var(--primary-color)" />
                    Medical Reminders
                </h3>
                <button
                    onClick={() => {
                        setShowForm(true);
                        setActiveTab('template');
                        // Reset form
                        setTitle('');
                        setDescription('');
                        setScheduledDate('');
                        setScheduledTime('');
                    }}
                    className="btn-premium"
                    style={{
                        padding: '0.75rem 1.5rem',
                        borderRadius: '1rem',
                        fontSize: '0.875rem',
                        boxShadow: '0 4px 12px rgba(99, 102, 241, 0.2)'
                    }}
                >
                    <Plus size={18} />
                    Add Reminder
                </button>
            </div>

            {/* Modal Overlay */}
            {showForm && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(15, 23, 42, 0.6)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000,
                    padding: '1.5rem'
                }} onClick={() => setShowForm(false)}>
                    <div style={{
                        backgroundColor: 'white',
                        borderRadius: '2rem',
                        width: '100%',
                        maxWidth: '550px',
                        maxHeight: '90vh',
                        overflowY: 'auto',
                        padding: '2rem',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                        position: 'relative'
                    }} onClick={e => e.stopPropagation()}>
                        <button
                            onClick={() => setShowForm(false)}
                            style={{
                                position: 'absolute',
                                top: '1.5rem',
                                right: '1.5rem',
                                border: 'none',
                                background: '#f1f5f9',
                                color: '#64748b',
                                borderRadius: '50%',
                                width: '32px',
                                height: '32px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                        >
                            <X size={20} />
                        </button>

                        <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1e293b', marginBottom: '0.5rem' }}>Set Reminder</h2>
                        <p style={{ color: '#64748b', marginBottom: '2rem', fontSize: '0.875rem' }}>Schedule medical care and tasks for your pet.</p>

                        <div style={{
                            display: 'flex',
                            gap: '0.5rem',
                            padding: '0.25rem',
                            backgroundColor: '#f1f5f9',
                            borderRadius: '0.75rem',
                            marginBottom: '2rem'
                        }}>
                            <button
                                onClick={() => setActiveTab('template')}
                                style={{
                                    flex: 1,
                                    padding: '0.75rem',
                                    borderRadius: '0.6rem',
                                    fontSize: '0.875rem',
                                    fontWeight: 700,
                                    border: 'none',
                                    cursor: 'pointer',
                                    backgroundColor: activeTab === 'template' ? 'white' : 'transparent',
                                    color: activeTab === 'template' ? '#1e293b' : '#64748b',
                                    boxShadow: activeTab === 'template' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none',
                                    transition: 'all 0.2s'
                                }}
                            >
                                Use Template
                            </button>
                            <button
                                onClick={() => setActiveTab('custom')}
                                style={{
                                    flex: 1,
                                    padding: '0.75rem',
                                    borderRadius: '0.6rem',
                                    fontSize: '0.875rem',
                                    fontWeight: 700,
                                    border: 'none',
                                    cursor: 'pointer',
                                    backgroundColor: activeTab === 'custom' ? 'white' : 'transparent',
                                    color: activeTab === 'custom' ? '#1e293b' : '#64748b',
                                    boxShadow: activeTab === 'custom' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none',
                                    transition: 'all 0.2s'
                                }}
                            >
                                Custom Task
                            </button>
                        </div>

                        {activeTab === 'template' && !title ? (
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem' }}>
                                {templates.map(template => (
                                    <button
                                        key={template.id}
                                        onClick={() => {
                                            setReminderType(template.type);
                                            setTitle(template.title);
                                            setDescription(template.description);
                                        }}
                                        style={{
                                            padding: '1.25rem',
                                            backgroundColor: 'white',
                                            border: '1px solid #e2e8f0',
                                            borderRadius: '1rem',
                                            cursor: 'pointer',
                                            textAlign: 'left',
                                            transition: 'all 0.2s',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '1rem',
                                            outline: 'none'
                                        }}
                                        className="hover-card"
                                    >
                                        <div style={{
                                            width: '8px',
                                            height: '40px',
                                            borderRadius: '4px',
                                            backgroundColor: getReminderColor(template.type)
                                        }} />
                                        <div>
                                            <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '1rem' }}>{template.title}</div>
                                            <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '0.25rem' }}>{template.description}</div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <form onSubmit={handleCreateCustomReminder} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                {activeTab === 'template' && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setTitle('');
                                            setDescription('');
                                        }}
                                        style={{
                                            alignSelf: 'flex-start',
                                            fontSize: '0.75rem',
                                            fontWeight: 700,
                                            color: '#6366f1',
                                            background: 'none',
                                            border: 'none',
                                            cursor: 'pointer',
                                            padding: 0,
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.25rem',
                                            marginBottom: '-0.5rem'
                                        }}
                                    >
                                        ← Back to Templates
                                    </button>
                                )}

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <div style={{ display: activeTab === 'template' ? 'none' : 'block' }}>
                                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.5rem' }}>Reminder Type</label>
                                        <select
                                            value={reminderType}
                                            onChange={(e) => setReminderType(e.target.value as any)}
                                            style={{
                                                width: '100%',
                                                padding: '0.875rem',
                                                borderRadius: '1rem',
                                                border: '2px solid #f1f5f9',
                                                fontSize: '0.925rem',
                                                backgroundColor: '#f8fafc',
                                                outline: 'none'
                                            }}
                                        >
                                            <option value="vaccination">Vaccination</option>
                                            <option value="injection">Injection</option>
                                            <option value="medication">Medication</option>
                                            <option value="checkup">Checkup</option>
                                            <option value="other">Other</option>
                                        </select>
                                    </div>
                                    <div style={{ gridColumn: activeTab === 'template' ? 'span 2' : 'auto' }}>
                                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.5rem' }}>Title</label>
                                        <input
                                            type="text"
                                            required
                                            disabled={activeTab === 'template'}
                                            placeholder="What is this reminder for?"
                                            value={title}
                                            onChange={(e) => setTitle(e.target.value)}
                                            style={{
                                                width: '100%',
                                                padding: '0.875rem',
                                                borderRadius: '1rem',
                                                border: '2px solid #f1f5f9',
                                                fontSize: '0.925rem',
                                                backgroundColor: activeTab === 'template' ? '#f8fafc' : 'white',
                                                boxSizing: 'border-box'
                                            }}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.5rem' }}>Notes (optional)</label>
                                    <textarea
                                        placeholder="Add any specific instructions..."
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '1rem',
                                            borderRadius: '1rem',
                                            border: '2px solid #f1f5f9',
                                            fontSize: '0.925rem',
                                            minHeight: '80px',
                                            boxSizing: 'border-box'
                                        }}
                                    />
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.5rem' }}>Scheduled Date</label>
                                        <input
                                            type="date"
                                            required
                                            value={scheduledDate}
                                            onChange={(e) => setScheduledDate(e.target.value)}
                                            style={{
                                                width: '100%',
                                                padding: '0.875rem',
                                                borderRadius: '1rem',
                                                border: '2px solid #f1f5f9',
                                                fontSize: '0.925rem',
                                                boxSizing: 'border-box'
                                            }}
                                        />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.5rem' }}>Scheduled Time</label>
                                        <input
                                            type="time"
                                            required
                                            value={scheduledTime}
                                            onChange={(e) => setScheduledTime(e.target.value)}
                                            style={{
                                                width: '100%',
                                                padding: '0.875rem',
                                                borderRadius: '1rem',
                                                border: '2px solid #f1f5f9',
                                                fontSize: '0.925rem',
                                                boxSizing: 'border-box'
                                            }}
                                        />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="btn-premium"
                                    style={{
                                        marginTop: '1rem',
                                        padding: '1rem',
                                        borderRadius: '1.25rem',
                                        fontSize: '1rem',
                                        width: '100%',
                                        boxShadow: '0 10px 15px -3px rgba(99, 102, 241, 0.3)'
                                    }}
                                >
                                    {loading ? 'Processing...' : activeTab === 'template' ? 'Confirm Schedule' : 'Create Reminder'}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {reminders.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {reminders.map(reminder => (
                        <div
                            key={reminder.id}
                            style={{
                                padding: '1.25rem',
                                backgroundColor: isDue(reminder.scheduled_date) ? '#fef2f2' : isUpcoming(reminder.scheduled_date) ? '#fffbeb' : '#f8fafc',
                                borderRadius: '1rem',
                                borderLeft: `4px solid ${getReminderColor(reminder.reminder_type)}`,
                                borderTop: '1px solid #f1f5f9',
                                borderRight: '1px solid #f1f5f9',
                                borderBottom: '1px solid #f1f5f9',
                                transition: 'all 0.2s',
                                position: 'relative'
                            }}
                            className="hover-card"
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
                                        <div style={{
                                            fontSize: '0.7rem',
                                            fontWeight: 800,
                                            padding: '0.2rem 0.5rem',
                                            borderRadius: '2rem',
                                            backgroundColor: `${getReminderColor(reminder.reminder_type)}15`,
                                            color: getReminderColor(reminder.reminder_type),
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.025em'
                                        }}>
                                            {reminder.reminder_type}
                                        </div>
                                        <div style={{ fontSize: '1rem', fontWeight: 800, color: '#1e293b' }}>
                                            {reminder.title}
                                        </div>
                                    </div>
                                    {reminder.description && (
                                        <div style={{ fontSize: '0.875rem', color: '#64748b', lineHeight: '1.4' }}>
                                            {reminder.description}
                                        </div>
                                    )}
                                </div>
                                {!reminder.is_completed && (
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button
                                            onClick={() => snoozeReminder(reminder.id)}
                                            style={{
                                                padding: '0.4rem 0.8rem',
                                                backgroundColor: '#f1f5f9',
                                                color: '#64748b',
                                                border: 'none',
                                                borderRadius: '0.6rem',
                                                fontSize: '0.75rem',
                                                fontWeight: 700,
                                                cursor: 'pointer',
                                                transition: 'all 0.2s'
                                            }}
                                        >
                                            Snooze
                                        </button>
                                        <button
                                            onClick={() => completeReminder(reminder.id)}
                                            style={{
                                                padding: '0.4rem 0.8rem',
                                                backgroundColor: '#10b981',
                                                color: 'white',
                                                border: 'none',
                                                borderRadius: '0.6rem',
                                                fontSize: '0.75rem',
                                                fontWeight: 700,
                                                cursor: 'pointer',
                                                transition: 'all 0.2s',
                                                boxShadow: '0 4px 6px -1px rgba(16, 185, 129, 0.2)'
                                            }}
                                        >
                                            Complete
                                        </button>
                                    </div>
                                )}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', fontSize: '0.75rem', color: '#94a3b8' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                    <Clock size={14} />
                                    <span style={{ fontWeight: 600 }}>
                                        {new Date(reminder.scheduled_date).toLocaleDateString(undefined, {
                                            month: 'short',
                                            day: 'numeric',
                                            year: 'numeric'
                                        })} at {new Date(reminder.scheduled_date).toLocaleTimeString(undefined, {
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        })}
                                    </span>
                                </div>
                                {reminder.is_completed && (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#10b981' }}>
                                        <CheckCircle size={14} />
                                        <span style={{ fontWeight: 700 }}>COMPLETED</span>
                                    </div>
                                )}
                                {isDue(reminder.scheduled_date) && !reminder.is_completed && (
                                    <div style={{
                                        color: '#ef4444',
                                        fontWeight: 800,
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.25rem'
                                    }}>
                                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#ef4444' }} />
                                        DUE NOW
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#94a3b8' }}>
                    <div style={{
                        width: '64px',
                        height: '64px',
                        borderRadius: '50%',
                        backgroundColor: '#f8fafc',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 1.5rem'
                    }}>
                        <Calendar size={32} color="#cbd5e1" />
                    </div>
                    <h4 style={{ color: '#475569', fontWeight: 700, marginBottom: '0.5rem', fontSize: '1.125rem' }}>All Caught Up</h4>
                    <p style={{ fontSize: '0.875rem' }}>No medical reminders found. Add one to stay on top of your pet's care.</p>
                </div>
            )}
        </div>
    );
};

export default MedicalReminders;
