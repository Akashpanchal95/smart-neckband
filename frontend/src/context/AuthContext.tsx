import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { getUserRole } from '../utils/auth';

interface AuthContextType {
    token: string | null;
    role: string | null;
    isAdmin: boolean;
    login: (token: string) => void;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
    const [role, setRole] = useState<string | null>(getUserRole());

    const isAdmin = role === 'admin' || role === 'super_admin';

    const login = (newToken: string) => {
        setToken(newToken);
        localStorage.setItem('token', newToken);
        setRole(getUserRole());
    };

    const logout = () => {
        setToken(null);
        setRole(null);
        localStorage.removeItem('token');
        localStorage.removeItem('user'); // Also cleanup if used
    };

    useEffect(() => {
        setRole(getUserRole());
    }, [token]);

    return (
        <AuthContext.Provider value={{ token, role, isAdmin, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
