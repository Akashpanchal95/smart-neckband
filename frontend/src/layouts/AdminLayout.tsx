import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Radio, ShieldAlert, FileText, LogOut, Shield, Menu, X, Stethoscope, Key, Brain, BarChart2, MapPin, ShieldCheck, User } from 'lucide-react';
import { getAdminEmail } from '../utils/auth';





import { Toaster } from 'react-hot-toast';

interface AdminLayoutProps {
    onLogout: () => void;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ onLogout }) => {
    const navigate = useNavigate();
    const [isSidebarOpen, setSidebarOpen] = React.useState(window.innerWidth >= 1024);

    const [adminEmail, setAdminEmail] = React.useState<string | null>(null);

    React.useEffect(() => {
        setAdminEmail(getAdminEmail());
    }, []);

    React.useLayoutEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/', { replace: true });
        }
    }, [navigate]);

    const handleLogout = () => {
        onLogout();
    };

    // Sidebar state is now fully controlled by user toggle button

    return (
        <div className="admin-container">
            <Toaster position="top-right" />

            {/* Mobile Toggle Button */}
            <button
                onClick={() => setSidebarOpen(!isSidebarOpen)}
                className="mobile-toggle-btn"
                aria-label="Toggle sidebar"
            >
                {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            {/* Sidebar */}
            <aside className={`admin-sidebar ${isSidebarOpen ? 'open' : ''}`}>
                <div className="admin-sidebar-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1 }}>
                        <div className="admin-logo-wrapper">
                            <Shield size={24} color="white" />
                        </div>
                        <div style={{ flex: 1 }}>
                            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>Admin Portal</h2>
                            <p style={{ margin: 0, fontSize: '0.75rem', color: '#94a3b8' }}>Smart Neckband</p>
                        </div>
                    </div>
                    <button
                        onClick={() => setSidebarOpen(!isSidebarOpen)}
                        className="sidebar-toggle-btn"
                        aria-label="Toggle sidebar"
                        title={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
                    >
                        {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>

                {/* Profile in Sidebar for Mobile/Small views */}
                <div style={{ padding: '0 1.5rem 1rem', display: isSidebarOpen ? 'block' : 'none' }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.75rem',
                        backgroundColor: 'rgba(255,255,255,0.05)',
                        borderRadius: '0.75rem',
                        border: '1px solid rgba(255,255,255,0.1)'
                    }}>
                        <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            backgroundColor: '#6366f1',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <User size={16} color="white" />
                        </div>
                        <div style={{ overflow: 'hidden' }}>
                            <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 600, color: 'white', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {adminEmail || 'Administrator'}
                            </p>
                            <p style={{ margin: 0, fontSize: '0.65rem', color: '#94a3b8' }}>System Admin</p>
                        </div>
                    </div>
                </div>

                <nav className="admin-nav">
                    <NavLink
                        to="/admin/dashboard"
                        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
                        onClick={() => window.innerWidth < 1024 && setSidebarOpen(false)}
                    >
                        <LayoutDashboard size={20} /> Dashboard
                    </NavLink>
                    <NavLink
                        to="/admin/analytics"
                        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
                        onClick={() => window.innerWidth < 1024 && setSidebarOpen(false)}
                    >
                        <BarChart2 size={20} /> Real-Time Analytics
                    </NavLink>

                    <NavLink
                        to="/admin/users"
                        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
                        onClick={() => window.innerWidth < 1024 && setSidebarOpen(false)}
                    >
                        <Users size={20} /> User Management
                    </NavLink>
                    <NavLink
                        to="/admin/devices"
                        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
                        onClick={() => window.innerWidth < 1024 && setSidebarOpen(false)}
                    >
                        <Radio size={20} /> Device Monitor
                    </NavLink>
                    <NavLink
                        to="/admin/alerts"
                        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
                        onClick={() => window.innerWidth < 1024 && setSidebarOpen(false)}
                    >
                        <ShieldAlert size={20} /> Health Alerts
                    </NavLink>

                    <NavLink
                        to="/admin/lost-pet-ops"
                        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
                        onClick={() => window.innerWidth < 1024 && setSidebarOpen(false)}
                    >
                        <MapPin size={20} /> Lost-Pet Ops
                    </NavLink>

                    <NavLink
                        to="/admin/logs"
                        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
                        onClick={() => window.innerWidth < 1024 && setSidebarOpen(false)}
                    >
                        <FileText size={20} /> Audit Logs
                    </NavLink>

                    <div style={{ height: '1px', backgroundColor: 'rgba(255,255,255,0.1)', margin: '1rem 1rem' }}></div>

                    <NavLink
                        to="/admin/vets"
                        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
                        onClick={() => window.innerWidth < 1024 && setSidebarOpen(false)}
                    >
                        <Stethoscope size={20} /> Vet Network
                    </NavLink>

                    <NavLink
                        to="/admin/partners"
                        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
                        onClick={() => window.innerWidth < 1024 && setSidebarOpen(false)}
                    >
                        <Key size={20} /> API Integrations
                    </NavLink>

                    <NavLink
                        to="/admin/ai-governance"
                        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
                        onClick={() => window.innerWidth < 1024 && setSidebarOpen(false)}
                    >
                        <Brain size={20} /> AI Governance
                    </NavLink>

                    <NavLink
                        to="/admin/reliability"
                        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
                        onClick={() => window.innerWidth < 1024 && setSidebarOpen(false)}
                    >
                        <ShieldCheck size={20} /> Reliability & Compliance
                    </NavLink>



                </nav>

                <button onClick={handleLogout} className="admin-logout-btn">
                    <LogOut size={20} /> Sign Out
                </button>
            </aside>

            {/* Floating Open Button - Only visible when sidebar is closed */}
            {
                !isSidebarOpen && (
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="sidebar-open-btn"
                        aria-label="Open sidebar"
                        title="Open sidebar"
                    >
                        <Menu size={20} />
                    </button>
                )
            }

            {/* Main Content Area */}
            <div className={`admin-content-wrapper ${isSidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>

                {/* Header */}
                <header className="admin-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                        <div className="admin-profile-info" style={{ textAlign: 'right' }}>
                            <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: '#1e293b' }}>
                                {adminEmail || 'Administrator'}
                            </p>
                            <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748b' }}>System Admin</p>
                        </div>
                        <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '12px',
                            backgroundColor: '#f1f5f9',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#6366f1'
                        }}>
                            <User size={20} />
                        </div>
                        <button onClick={handleLogout} className="header-logout-btn">
                            <LogOut size={18} /> Log Out
                        </button>
                    </div>
                </header>

                <main className="admin-main">
                    <Outlet />
                </main>
            </div>


            <style>{`
                :root {
                    --sidebar-width: 280px;
                }

                .admin-container {
                    display: flex;
                    min-height: 100vh;
                    background-color: #f8fafc;
                    overflow-x: hidden;
                    position: relative;
                }

                .mobile-toggle-btn {
                    position: fixed;
                    top: 1rem;
                    left: 1rem;
                    z-index: 50;
                    padding: 0.5rem;
                    background-color: #1e293b;
                    color: white;
                    border-radius: 0.5rem;
                    border: none;
                    display: none;
                    cursor: pointer;
                    box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
                    align-items: center;
                    justify-content: center;
                }

                .sidebar-open-btn {
                    position: fixed;
                    top: 1.5rem;
                    left: 1.5rem;
                    z-index: 50;
                    padding: 0.75rem;
                    background-color: #6366f1;
                    color: white;
                    border-radius: 0.75rem;
                    border: none;
                    cursor: pointer;
                    box-shadow: 0 4px 12px -2px rgba(99, 102, 241, 0.4);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 48px;
                    height: 48px;
                    transition: all 0.2s;
                }

                .sidebar-open-btn:hover {
                    background-color: #4f46e5;
                    transform: scale(1.05);
                    box-shadow: 0 6px 16px -2px rgba(99, 102, 241, 0.5);
                }

                .sidebar-open-btn:active {
                    transform: scale(0.95);
                }

                .admin-sidebar {
                    width: var(--sidebar-width);
                    background-color: #1e293b;
                    color: white;
                    display: flex;
                    flex-direction: column;
                    padding: 0;
                    position: fixed;
                    top: 0;
                    left: 0;
                    height: 100vh;
                    overflow-y: auto;
                    overflow-x: hidden;
                    z-index: 40;
                    transition: transform 0.3s ease-in-out;
                    transform: translateX(-100%);
                }

                .admin-sidebar.open {
                    transform: translateX(0);
                }

                .admin-sidebar-header {
                    display: flex;
                    align-items: center;
                    gap: 1rem;
                    padding: 1.5rem;
                    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                    margin-bottom: 1rem;
                }

                .sidebar-toggle-btn {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 0.5rem;
                    border-radius: 0.5rem;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    background-color: rgba(255, 255, 255, 0.05);
                    color: #cbd5e1;
                    cursor: pointer;
                    transition: all 0.2s;
                    width: 36px;
                    height: 36px;
                    flex-shrink: 0;
                }

                .sidebar-toggle-btn:hover {
                    background-color: rgba(255, 255, 255, 0.1);
                    border-color: rgba(255, 255, 255, 0.2);
                    color: white;
                }

                .admin-logo-wrapper {
                    background-color: #6366f1;
                    padding: 0.5rem;
                    border-radius: 0.75rem;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .admin-nav {
                    display: flex;
                    flex-direction: column;
                    gap: 0.5rem;
                    flex: 1;
                    padding: 0 1rem;
                }

                .admin-nav-item {
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    padding: 0.875rem 1rem;
                    color: #94a3b8;
                    text-decoration: none;
                    border-radius: 0.75rem;
                    transition: all 0.2s;
                    font-weight: 500;
                    margin-bottom: 0.25rem;
                }

                .admin-nav-item:hover {
                    color: #e2e8f0;
                    background-color: rgba(255,255,255,0.05);
                }

                .admin-nav-item.active {
                    color: white;
                    background-color: #6366f1;
                    box-shadow: 0 4px 12px -2px rgba(99, 102, 241, 0.4);
                }

                .admin-logout-btn {
                    margin-top: auto;
                    display: flex;
                    align-items: center;
                    gap: 0.75rem;
                    padding: 1rem 1.5rem;
                    background-color: rgba(255,255,255,0.05);
                    border: none;
                    border-radius: 0;
                    color: #cbd5e1;
                    cursor: pointer;
                    transition: all 0.2s;
                    width: 100%;
                    font-size: 0.9rem;
                    font-weight: 600;
                    border-top: 1px solid rgba(255, 255, 255, 0.1);
                }

                .admin-logout-btn:hover {
                    background-color: rgba(255,255,255,0.1);
                    color: white;
                }

                .admin-content-wrapper {
                    flex: 1;
                    transition: margin-left 0.3s ease-in-out, width 0.3s ease-in-out;
                    display: flex;
                    flex-direction: column;
                    min-width: 0;
                    width: 100%;
                    margin-left: 0;
                    position: relative;
                    overflow-x: hidden;
                    box-sizing: border-box;
                }

                .admin-content-wrapper.sidebar-open {
                    margin-left: var(--sidebar-width);
                    width: calc(100vw - var(--sidebar-width));
                    max-width: calc(100vw - var(--sidebar-width));
                }

                .admin-content-wrapper.sidebar-closed {
                    margin-left: 0;
                    width: 100vw;
                    max-width: 100vw;
                }

                .admin-header {
                    height: 70px;
                    background-color: white;
                    border-bottom: 1px solid #e2e8f0;
                    display: flex;
                    align-items: center;
                    justify-content: flex-end;
                    padding: 0 2.5rem;
                    position: sticky;
                    top: 0;
                    z-index: 30;
                    width: 100%;
                    max-width: 100%;
                    box-sizing: border-box;
                }

                .header-logout-btn {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                    padding: 0.5rem 1rem;
                    border-radius: 0.5rem;
                    border: 1px solid #e2e8f0;
                    background-color: white;
                    color: #64748b;
                    cursor: pointer;
                    font-size: 0.875rem;
                    font-weight: 500;
                    transition: all 0.2s;
                }

                .admin-main {
                    padding: 2.5rem;
                    flex: 1;
                    width: 100%;
                    max-width: 100%;
                    box-sizing: border-box;
                    overflow-x: hidden;
                    position: relative;
                    min-width: 0;
                    margin: 0;
                }


                @keyframes pulse-red {
                    0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
                    70% { box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
                    100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
                }

                @media (min-width: 1025px) {
                    .admin-sidebar {
                        position: fixed !important;
                        left: 0 !important;
                        transition: transform 0.3s ease-in-out !important;
                    }
                    .admin-sidebar.open {
                        transform: translateX(0) !important;
                    }
                    .admin-sidebar:not(.open) {
                        transform: translateX(-100%) !important;
                    }
                    .admin-content-wrapper.sidebar-open {
                        margin-left: var(--sidebar-width) !important;
                        width: calc(100vw - var(--sidebar-width)) !important;
                        max-width: calc(100vw - var(--sidebar-width)) !important;
                    }
                    .admin-content-wrapper.sidebar-closed {
                        margin-left: 0 !important;
                        width: 100vw !important;
                        max-width: 100vw !important;
                    }
                    .admin-header {
                        width: 100% !important;
                        max-width: 100% !important;
                    }
                    .admin-main {
                        width: 100% !important;
                        max-width: 100% !important;
                        padding-left: 2.5rem;
                        padding-right: 2.5rem;
                        box-sizing: border-box;
                    }
                    .sidebar-toggle-btn {
                        display: flex !important;
                    }
                    .sidebar-open-btn {
                        display: flex !important;
                    }
                    .mobile-toggle-btn {
                        display: none !important;
                    }
                }

                @media (max-width: 1024px) {
                    .mobile-toggle-btn {
                        display: flex;
                    }
                    .sidebar-open-btn {
                        display: flex !important;
                        top: 1rem;
                        left: 1rem;
                        width: 44px;
                        height: 44px;
                    }
                    .admin-sidebar {
                        box-shadow: 2px 0 10px rgba(0, 0, 0, 0.1);
                    }
                    .admin-content-wrapper {
                        margin-left: 0 !important;
                        width: 100vw !important;
                        max-width: 100vw !important;
                    }
                    .admin-content-wrapper.sidebar-open,
                    .admin-content-wrapper.sidebar-closed {
                        margin-left: 0 !important;
                        width: 100vw !important;
                        max-width: 100vw !important;
                    }
                    .admin-header {
                        width: 100% !important;
                        max-width: 100% !important;
                        padding-left: 1.5rem;
                        padding-right: 1.5rem;
                    }
                    .admin-main {
                        width: 100% !important;
                        max-width: 100% !important;
                        padding-left: 1.5rem;
                        padding-right: 1.5rem;
                        box-sizing: border-box;
                    }
                    .sidebar-toggle-btn {
                        display: flex !important;
                    }
                }

            `}</style>
        </div >
    );

};

export default AdminLayout;
