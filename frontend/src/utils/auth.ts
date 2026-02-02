/**
 * Auth utility functions
 */

export interface DecodedToken {
    id: number;
    email: string;
    role?: string;
    iat?: number;
    exp?: number;
}

/**
 * Decode JWT token (client-side, no verification)
 * Note: In production, tokens should be verified server-side
 */
export function decodeToken(token: string): DecodedToken | null {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
            atob(base64)
                .split('')
                .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
        );
        return JSON.parse(jsonPayload);
    } catch (error) {
        console.error('Error decoding token:', error);
        return null;
    }
}

/**
 * Get current user ID from token
 */
export function getUserId(): number | null {
    const token = localStorage.getItem('token');
    if (!token) return null;

    const decoded = decodeToken(token);
    return decoded?.id || null;
}

/**
 * Get current user email from token
 */
export function getUserEmail(): string | null {
    const token = localStorage.getItem('token');
    if (!token) return null;

    const decoded = decodeToken(token);
    return decoded?.email || null;
}
/**
 * Get current admin email from token
 */
export function getAdminEmail(): string | null {
    const token = localStorage.getItem('token');
    if (!token) return null;

    const decoded = decodeToken(token);
    return decoded?.email || null;
}

/**
 * Get current user role from token
 */
export function getUserRole(): string | null {
    const token = localStorage.getItem('token');
    if (!token) return null;

    const decoded = decodeToken(token);
    return decoded?.role || null;
}
