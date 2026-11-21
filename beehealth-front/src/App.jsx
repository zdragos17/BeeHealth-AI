import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation } from 'react-router-dom';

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
import SiteHeader from './components/SiteHeader';
import SiteFooter from './components/SiteFooter';
import RequireAuthentication from './components/RequireAuthentication';

function RouteContent({ notification, setNotification }) {
    const location = useLocation();
    const [username, setUsername] = useState('');

    useEffect(() => {
        let isCurrent = true;

        api.get('/users/me')
            .then((response) => {
                if (isCurrent) setUsername(response.data.username || '');
            })
            .catch(() => {
                if (isCurrent) setUsername('');
            });

        return () => {
            isCurrent = false;
        };
    }, [location.pathname]);

    return (
        <div className="app-shell">
            <SiteHeader username={username} setUsername={setUsername} />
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

            <div className="app-main">
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/news" element={<News />} />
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
            </div>

            <SiteFooter username={username} />
        </div>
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