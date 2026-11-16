import { useEffect, useState } from 'react';
import {
    BrowserRouter as Router,
    Link,
    NavLink,
    Navigate,
    Route,
    Routes,
    useNavigate,
    useLocation,
} from 'react-router-dom';
import { Activity, ArrowUpRight } from 'lucide-react';

import './App.css';
import Login from './pages/Login';
import Register from './pages/Register';
import VerifyEmail from './pages/VerifyEmail';
import Home from './pages/Home';
import News from './pages/News';
import Dashboard from './pages/Dashboard';
import AiAnalysis from './pages/AiAnalysis';
import ApiaryList from './pages/ApiaryList';
import HiveList from './pages/HiveList';
import Statistics from './pages/Statistics';
import HiveDetails from './pages/HiveDetails';
import AiConsultant from './pages/AiConsultant';
import Alerts from './pages/Alerts';
import api from './services/api';
import { connectToAlerts } from './services/notifications';

const publicPaths = new Set(['/', '/login', '/register', '/verify-email']);

function SiteHeader() {
    const location = useLocation();
    const navigate = useNavigate();
    const [username, setUsername] = useState('');
    const [logoutError, setLogoutError] = useState('');
    const isPublicPage = publicPaths.has(location.pathname)
        || (location.pathname === '/news' && !username);

    useEffect(() => {
        let isCurrent = true;

        api.get('/users/me')
            .then((response) => {
                if (isCurrent) setUsername(response.data.username || '');
            })
            .catch(() => {
                if (!isCurrent) return;
                setUsername('');
            });

        return () => {
            isCurrent = false;
        };
    }, [location.pathname, navigate]);

    const handleLogout = async () => {
        setLogoutError('');
        try {
            await api.post('/auth/logout');
            localStorage.removeItem('user');
            setUsername('');
            navigate('/login', { replace: true });
        } catch (error) {
            console.error('Eroare la deconectare:', error);
            setLogoutError('Nu am putut închide sesiunea. Încearcă din nou.');
        }
    };

    const links = [
        { to: '/dashboard', label: 'Panou' },
        { to: '/apiaries', label: 'Stupine' },
        { to: '/ai-analysis', label: 'Analiză AI' },
        { to: '/alerts', label: 'Alerte' },
        { to: '/statistics', label: 'Rapoarte' },
        { to: '/ai-consultant', label: 'Consultant AI' },
        { to: '/news', label: 'Noutăți' },
    ];

    return (
        <header className={`site-header ${isPublicPage ? 'site-header--public' : 'site-header--app'}`}>
            <Link className="site-brand" to="/" aria-label="BeeHealth, pagina principală">
                <span className="site-brand__mark"><Activity aria-hidden="true" /></span>
                <span>BeeHealth<span className="site-brand__accent">.</span></span>
            </Link>

            {isPublicPage ? (
                <>
                    <nav className="site-nav site-nav--public" aria-label="Navigare principală">
                        <NavLink to="/" end className={({ isActive }) => `site-nav__link ${isActive ? 'is-active' : ''}`}>
                            Acasă
                        </NavLink>
                        <a className="site-nav__link" href="/#features">Funcționalități</a>
                        <a className="site-nav__link" href="/#news">
                            Noutăți
                        </a>
                        <Link to={username ? '/dashboard' : '/login'} className="site-nav__link">
                            Aplicația
                        </Link>
                    </nav>
                    <div className="site-header__actions">
                        {username ? (
                            <div className="site-header__account">
                                <span className="site-header__username">{username}</span>
                                <button className="site-button site-button--logout" onClick={handleLogout}>
                                    Deconectare
                                </button>
                            </div>
                        ) : (
                            <>
                                <Link className="site-button site-button--quiet" to="/login">Autentificare</Link>
                                <Link className="site-button site-button--primary" to="/register">
                                    Creează cont <ArrowUpRight size={16} aria-hidden="true" />
                                </Link>
                            </>
                        )}
                    </div>
                </>
            ) : (
                <>
                    <nav className="site-nav site-nav--app" aria-label="Navigare în aplicație">
                        {links.map((link) => (
                            <NavLink
                                key={link.to}
                                to={link.to}
                                className={({ isActive }) => `site-nav__link ${isActive ? 'is-active' : ''}`}
                            >
                                {link.label}
                            </NavLink>
                        ))}
                    </nav>
                    {username && (
                        <div className="site-header__account">
                            <span className="site-header__username">{username}</span>
                            <button className="site-button site-button--logout" onClick={handleLogout}>
                                Deconectare
                            </button>
                        </div>
                    )}
                </>
            )}
            {logoutError && <span className="site-header__error" role="alert">{logoutError}</span>}
        </header>
    );
}

function RequireAuthentication({ children }) {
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

function RouteContent({ notification, setNotification }) {
    return (
        <>
            <SiteHeader />
            {notification && (
                <aside className="site-toast" role="alert">
                    <div className="site-toast__topline">
                        <span className="site-toast__eyebrow">Alertă nouă</span>
                        <button
                            className="site-toast__close"
                            onClick={() => setNotification(null)}
                            aria-label="Închide notificarea"
                        >
                            ×
                        </button>
                    </div>
                    <strong>{notification.status}</strong>
                    <p>{notification.message}</p>
                    <span className="site-toast__hive">Stup #{notification.hiveId}</span>
                </aside>
            )}

            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/news" element={<RequireAuthentication><News /></RequireAuthentication>} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/dashboard" element={<RequireAuthentication><Dashboard /></RequireAuthentication>} />
                <Route path="/ai-analysis" element={<RequireAuthentication><AiAnalysis /></RequireAuthentication>} />
                <Route path="/apiaries" element={<RequireAuthentication><ApiaryList /></RequireAuthentication>} />
                <Route path="/apiaries/:id/hives" element={<RequireAuthentication><HiveList /></RequireAuthentication>} />
                <Route path="/statistics" element={<RequireAuthentication><Statistics /></RequireAuthentication>} />
                <Route path="/hive/:id/details" element={<RequireAuthentication><HiveDetails /></RequireAuthentication>} />
                <Route path="/ai-consultant" element={<RequireAuthentication><AiConsultant /></RequireAuthentication>} />
                <Route path="/alerts" element={<RequireAuthentication><Alerts /></RequireAuthentication>} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </>
    );
}

function App() {
    const [notification, setNotification] = useState(null);

    useEffect(() => {
        const disconnect = connectToAlerts((alert) => {
            setNotification(alert);
            window.setTimeout(() => setNotification(null), 7000);
        });

        return disconnect;
    }, []);

    return (
        <Router>
            <RouteContent notification={notification} setNotification={setNotification} />
        </Router>
    );
}

export default App;
