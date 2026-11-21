import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Activity, ArrowUpRight } from 'lucide-react';
import api from '../services/api';

const publicPaths = new Set(['/', '/login', '/register', '/verify-email']);

export default function SiteHeader({ username, setUsername }) {
    const location = useLocation();
    const navigate = useNavigate();
    const [logoutError, setLogoutError] = useState('');
    const isPublicPage = publicPaths.has(location.pathname)
        || (location.pathname === '/news' && !username);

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
            <Link
                className="site-brand"
                to={username ? '/dashboard' : '/'}
                aria-label={username ? 'BeeHealth, panoul de control' : 'BeeHealth, pagina principală'}
            >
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
