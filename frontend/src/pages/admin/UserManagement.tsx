import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';

import { ShieldOff, Search, Trash2, ShieldCheck, UserPlus, X, Edit } from 'lucide-react';

import toast from 'react-hot-toast';


interface UserData {
    id: number;
    email: string;
    full_name: string;
    phone_number: string;
    role: string;
    is_active: boolean;
    created_at: string;
}


const UserManagement: React.FC = () => {
    const [users, setUsers] = useState<UserData[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isAddingUser, setIsAddingUser] = useState(false);
    const [editingUser, setEditingUser] = useState<UserData | null>(null);
    const [newUser, setNewUser] = useState({
        email: '',
        password: '',
        fullName: '',
        phoneNumber: '',
        role: 'user'
    });

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get(`${API_BASE_URL}/api/admin/users`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setUsers(res.data || []);
        } catch (err) {
            toast.error('Failed to load users');
        }
    };

    const createUser = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${API_BASE_URL}/api/admin/users`, newUser, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('User created successfully');
            setIsAddingUser(false);
            setNewUser({ email: '', password: '', fullName: '', phoneNumber: '', role: 'user' });
            fetchUsers();
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to create user');
        }
    };

    const updateUser = async (e: React.FormEvent) => {
        e.preventDefault();
        const userId = editingUser.id;
        if (!userId && userId !== 0) {
            toast.error('Cannot update: User ID is missing');
            return;
        }
        try {
            const token = localStorage.getItem('token');
            await axios.patch(`${API_BASE_URL}/api/admin/users/${userId}`, {
                full_name: editingUser.full_name,
                email: editingUser.email,
                phone_number: editingUser.phone_number,
                role: editingUser.role,
                is_active: editingUser.is_active
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('User updated successfully');
            setEditingUser(null);
            fetchUsers();
        } catch (err: any) {
            toast.error(err.response?.data?.error || 'Failed to update user');
        }
    };

    const toggleStatus = async (user: UserData) => {
        let newRole = 'user';
        if (user.role === 'user') newRole = 'support';
        else if (user.role === 'support') newRole = 'admin';
        else newRole = 'user';

        toast.promise(
            axios.patch(`${API_BASE_URL}/api/admin/users/${user.id}/status`,
                { role: newRole },
                { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
            ).then(() => fetchUsers()),
            {
                loading: 'Updating role...',
                success: `User role changed to ${newRole}`,
                error: 'Failed to update role',
            }
        );
    };

    const toggleActive = async (user: UserData) => {
        const newStatus = !user.is_active;
        toast.promise(
            axios.patch(`${API_BASE_URL}/api/admin/users/${user.id}/status`,
                { is_active: newStatus },
                { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
            ).then(() => fetchUsers()),
            {
                loading: newStatus ? 'Activating account...' : 'Deactivating account...',
                success: newStatus ? 'Account activated' : 'Account deactivated',
                error: 'Failed to update status',
            }
        );
    };


    const deleteUser = async (id: number, email: string) => {
        if (!window.confirm(`Are you sure you want to PERMANENTLY delete user ${email}? All their dogs and data will be lost.`)) {
            return;
        }

        toast.promise(
            axios.delete(`${API_BASE_URL}/api/admin/users/${id}`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            }).then(() => fetchUsers()),
            {
                loading: 'Deleting user...',
                success: 'User and all data removed',
                error: (err) => err.response?.data?.error || 'Failed to delete user',
            }
        );
    };


    const filteredUsers = users.filter(u =>
        u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box', overflowX: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b', margin: 0 }}>User Management</h1>

                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div style={{ position: 'relative' }} title="Search users by name or email">
                        <Search size={20} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                        <input
                            type="text"
                            placeholder="Search users..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{
                                padding: '0.75rem 1rem 0.75rem 3rem',
                                borderRadius: '2rem',
                                border: '1px solid #e2e8f0',
                                width: '300px',
                                fontSize: '0.9rem'
                            }}
                        />
                    </div>
                    <button
                        onClick={() => setIsAddingUser(true)}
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
                            fontSize: '0.875rem'
                        }}
                        title="Create a new user account manually"
                    >
                        <UserPlus size={18} /> Add User
                    </button>
                </div>
            </div>

            {isAddingUser && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 1000
                }}>
                    <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', width: '400px', position: 'relative' }}>
                        <button onClick={() => setIsAddingUser(false)} style={{ position: 'absolute', right: '1rem', top: '1rem', border: 'none', background: 'none', cursor: 'pointer' }} title="Cancel and close this form">
                            <X size={20} />
                        </button>
                        <h2 style={{ marginBottom: '1.5rem' }}>Add New User</h2>
                        <form onSubmit={createUser} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <input
                                placeholder="Full Name"
                                value={newUser.fullName}
                                onChange={e => setNewUser({ ...newUser, fullName: e.target.value })}
                                style={{ padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}
                                required
                            />
                            <input
                                placeholder="Email"
                                type="email"
                                value={newUser.email}
                                onChange={e => setNewUser({ ...newUser, email: e.target.value })}
                                style={{ padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}
                                required
                            />
                            <input
                                placeholder="Password"
                                type="password"
                                value={newUser.password}
                                onChange={e => setNewUser({ ...newUser, password: e.target.value })}
                                style={{ padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}
                                required
                            />
                            <input
                                placeholder="Phone Number"
                                value={newUser.phoneNumber}
                                onChange={e => setNewUser({ ...newUser, phoneNumber: e.target.value })}
                                style={{ padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}
                            />
                            <select
                                value={newUser.role}
                                onChange={e => setNewUser({ ...newUser, role: e.target.value })}
                                style={{ padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}
                            >
                                <option value="user">User</option>
                                <option value="support">Support</option>
                                <option value="admin">Admin</option>
                            </select>
                            <button type="submit" style={{ padding: '1rem', backgroundColor: '#6366f1', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: 600, cursor: 'pointer', marginTop: '1rem' }}>
                                Create Account
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {editingUser && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 1000
                }}>
                    <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', width: '400px', position: 'relative' }}>
                        <button onClick={() => setEditingUser(null)} style={{ position: 'absolute', right: '1rem', top: '1rem', border: 'none', background: 'none', cursor: 'pointer' }} title="Discard changes and close">
                            <X size={20} />
                        </button>
                        <h2 style={{ marginBottom: '1.5rem' }}>Edit User</h2>
                        <form onSubmit={updateUser} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <label style={{ fontSize: '0.8rem', color: '#64748b' }}>Full Name</label>
                            <input
                                value={editingUser.full_name}
                                onChange={e => setEditingUser({ ...editingUser, full_name: e.target.value })}
                                style={{ padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}
                                required
                            />
                            <label style={{ fontSize: '0.8rem', color: '#64748b' }}>Email</label>
                            <input
                                type="email"
                                value={editingUser.email}
                                onChange={e => setEditingUser({ ...editingUser, email: e.target.value })}
                                style={{ padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}
                                required
                            />
                            <label style={{ fontSize: '0.8rem', color: '#64748b' }}>Phone Number</label>
                            <input
                                value={editingUser.phone_number || ''}
                                onChange={e => setEditingUser({ ...editingUser, phone_number: e.target.value })}
                                style={{ padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}
                            />
                            <label style={{ fontSize: '0.8rem', color: '#64748b' }}>Role</label>
                            <select
                                value={editingUser.role}
                                onChange={e => setEditingUser({ ...editingUser, role: e.target.value })}
                                style={{ padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}
                            >
                                <option value="user">User</option>
                                <option value="support">Support</option>
                                <option value="admin">Admin</option>
                            </select>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                                <input
                                    type="checkbox"
                                    checked={editingUser.is_active}
                                    onChange={e => setEditingUser({ ...editingUser, is_active: e.target.checked })}
                                    id="is_active_check"
                                />
                                <label htmlFor="is_active_check" style={{ fontSize: '0.9rem', cursor: 'pointer' }}>Account Active</label>
                            </div>
                            <button type="submit" style={{ padding: '1rem', backgroundColor: '#6366f1', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: 600, cursor: 'pointer', marginTop: '1rem' }}>
                                Save Changes
                            </button>
                        </form>
                    </div>
                </div>
            )}

            <div style={{
                backgroundColor: 'white',
                borderRadius: '1rem',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                overflow: 'hidden',
                width: '100%',
                maxWidth: '100%',
                boxSizing: 'border-box',
                overflowX: 'auto'
            }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
                    <thead>
                        <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                            <th style={{ padding: '1rem 1.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#64748b' }}>User</th>
                            <th style={{ padding: '1rem 1.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#64748b' }}>Role</th>
                            <th style={{ padding: '1rem 1.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#64748b' }}>Info</th>
                            <th style={{ padding: '1rem 1.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#64748b' }}>Joined</th>
                            <th style={{ padding: '1rem 1.5rem', fontSize: '0.875rem', fontWeight: 600, color: '#64748b' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.map(user => (
                            <tr key={user.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                <td style={{ padding: '1rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6366f1', fontWeight: 700 }}>
                                        {user.full_name ? user.full_name.charAt(0) : 'U'}
                                    </div>
                                    <div>
                                        <p style={{ margin: 0, fontWeight: 600, color: '#1e293b' }}>{user.full_name || 'Unnamed'}</p>
                                        <p style={{ margin: 0, fontSize: '0.875rem', color: '#64748b' }}>{user.email}</p>
                                    </div>
                                </td>
                                <td style={{ padding: '1rem 1.5rem' }}>
                                    <span style={{
                                        padding: '0.25rem 0.75rem',
                                        borderRadius: '1rem',
                                        fontSize: '0.75rem',
                                        fontWeight: 600,
                                        backgroundColor: user.role === 'admin' ? '#f0fdf4' : '#f1f5f9',
                                        color: user.role === 'admin' ? '#16a34a' : '#64748b'
                                    }}>
                                        {user.role}
                                    </span>
                                    {!user.is_active && (
                                        <span style={{
                                            marginLeft: '0.5rem',
                                            padding: '0.25rem 0.5rem',
                                            borderRadius: '0.5rem',
                                            fontSize: '0.65rem',
                                            fontWeight: 800,
                                            backgroundColor: '#fee2e2',
                                            color: '#ef4444'
                                        }}>
                                            DISABLED
                                        </span>
                                    )}
                                </td>

                                <td style={{ padding: '1rem 1.5rem', color: '#64748b', fontSize: '0.9rem' }}>
                                    {user.phone_number || 'N/A'}
                                </td>
                                <td style={{ padding: '1rem 1.5rem', color: '#64748b', fontSize: '0.9rem' }}>
                                    {new Date(user.created_at).toLocaleDateString()}
                                </td>
                                <td style={{ padding: '1rem 1.5rem' }}>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button
                                            onClick={() => toggleActive(user)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                cursor: 'pointer',
                                                color: user.is_active ? '#10b981' : '#64748b',
                                                padding: '0.5rem',
                                                borderRadius: '0.5rem',
                                                transition: 'background 0.2s',
                                                display: 'flex',
                                                alignItems: 'center'
                                            }}
                                            title={user.is_active ? "Deactivate User" : "Activate User"}
                                        >
                                            <ShieldCheck size={18} style={{ opacity: user.is_active ? 1 : 0.3 }} />
                                        </button>
                                        <button
                                            onClick={() => toggleStatus(user)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                cursor: 'pointer',
                                                color: '#6366f1',
                                                padding: '0.5rem',
                                                borderRadius: '0.5rem',
                                                transition: 'background 0.2s',
                                                display: 'flex',
                                                alignItems: 'center'
                                            }}
                                            title="Cycle Role (User -> Support -> Admin)"
                                        >
                                            <ShieldOff size={18} />
                                        </button>

                                        <button
                                            onClick={() => setEditingUser(user)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                cursor: 'pointer',
                                                color: '#64748b',
                                                padding: '0.5rem',
                                                borderRadius: '0.5rem',
                                                transition: 'background 0.2s',
                                                display: 'flex',
                                                alignItems: 'center'
                                            }}
                                            title="Edit full user details"
                                        >
                                            <Edit size={18} />
                                        </button>

                                        <button
                                            onClick={() => deleteUser(user.id, user.email)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                cursor: 'pointer',
                                                color: '#ef4444',
                                                padding: '0.5rem',
                                                borderRadius: '0.5rem',
                                                transition: 'background 0.2s',
                                                display: 'flex',
                                                alignItems: 'center'
                                            }}
                                            title="Delete User Permanently"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </td>

                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default UserManagement;
