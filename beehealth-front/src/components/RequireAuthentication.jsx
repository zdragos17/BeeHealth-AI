import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import api from '../services/api';

export default function RequireAuthentication({ children }) {
    const location = useLocation();
    const [authenticated, setAuthenticated] = useState(null);

    useEffect(() => {
        let isCurrent = true;

        api.get('/users/me')
            .then(() => {
                if (isCurrent) setAuthenticated(true);
            })
            .catch(() => {
                if (isCurrent) setAuthenticated(false);
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    if (authenticated === null) {
        return (
            <main className="route-check" aria-live="polite">
                <span className="route-check__dot" />
                <p>Verificăm sesiunea…</p>
            </main>
        );
    }

    if (!authenticated) {
        return <Navigate to="/" replace state={{ from: location }} />;
    }

    return children;
}
