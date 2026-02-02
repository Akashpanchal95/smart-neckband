import { LogOut, LayoutDashboard, Dog, PlusCircle, PawPrint, Brain, Stethoscope, MessageSquare, User } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { getUserEmail } from '../utils/auth';
import React, { useState, useEffect } from 'react';

interface NavbarProps {
    onLogout: () => void;
}

const Navbar: React.FC<NavbarProps> = ({ onLogout }) => {
    const [userEmail, setUserEmail] = useState<string | null>(null);

    useEffect(() => {
        setUserEmail(getUserEmail());
    }, []);

    return (
        <nav className="navbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '3rem' }}>
                <div className="nav-brand">
                    <PawPrint
                        size={32}
                        strokeWidth={2.5}
                        style={{
                            color: '#6366f1',
                            filter: 'drop-shadow(0 2px 4px rgba(99, 102, 241, 0.4))'
                        }}
                    />
                    Smart NeckBand
                </div>
                <div className="nav-links">
                    <NavLink
                        to="/dashboard"
                        className={({ isActive }) => `nav-link-btn ${isActive ? 'active' : ''}`}
                    >
                        <LayoutDashboard size={24} />
                        <span>Dashboard</span>
                    </NavLink>
                    <NavLink
                        to="/dogs"
                        className={({ isActive }) => `nav-link-btn ${isActive ? 'active' : ''}`}
                    >
                        <Dog size={24} />
                        <span>Dogs</span>
                    </NavLink>
                    <NavLink
                        to="/register"
                        className={({ isActive }) => `nav-link-btn ${isActive ? 'active' : ''}`}
                    >
                        <PlusCircle size={24} />
                        <span>Register Pet</span>
                    </NavLink>
                    <div style={{ width: '1px', height: '32px', backgroundColor: 'rgba(0,0,0,0.1)', margin: '0 0.5rem' }}></div>
                    <NavLink
                        to="/pet-care"
                        className={({ isActive }) => `nav-link-btn ${isActive ? 'active' : ''}`}
                    >
                        <MessageSquare size={24} />
                        <span>Pet Care</span>
                    </NavLink>
                    <NavLink
                        to="/tele-vet"
                        className={({ isActive }) => `nav-link-btn ${isActive ? 'active' : ''}`}
                    >
                        <Stethoscope size={24} />
                        <span>Tele-Vet</span>
                    </NavLink>
                    <NavLink
                        to="/ai-health"
                        className={({ isActive }) => `nav-link-btn ${isActive ? 'active' : ''}`}
                    >
                        <Brain size={24} />
                        <span>AI Health</span>
                    </NavLink>
                </div>
            </div>
            <div className="nav-actions">
                {userEmail && (
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.5rem 1rem',
                        backgroundColor: '#f1f5f9',
                        borderRadius: '0.75rem',
                        color: '#475569',
                        fontWeight: 600,
                        fontSize: '0.9rem'
                    }}>
                        <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            backgroundColor: '#6366f1',
                            color: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <User size={18} />
                        </div>
                        <span>{userEmail}</span>
                    </div>
                )}
                <button className="logout-btn" onClick={onLogout}>
                    <LogOut size={24} />
                    <span>Logout</span>
                </button>
            </div>
        </nav>
    );
};

export default Navbar;
