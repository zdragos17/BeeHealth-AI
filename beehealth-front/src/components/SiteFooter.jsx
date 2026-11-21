import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';

export default function SiteFooter({ username }) {
    return (
        <footer className="site-footer">
            <Link
                className="site-brand"
                to={username ? '/dashboard' : '/'}
                aria-label={username ? 'BeeHealth, panoul de control' : 'BeeHealth, pagina principală'}
            >
                <span className="site-brand__mark"><Activity aria-hidden="true" /></span>
                <span>BeeHealth<span className="site-brand__accent">.</span></span>
            </Link>
            <p>Un spațiu digital pentru o apicultură mai atentă.</p>
            <span>© BeeHealth AI</span>
        </footer>
    );
}
