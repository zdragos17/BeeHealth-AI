import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Activity,
    ArrowRight,
    AudioLines,
    BellRing,
    BookOpen,
    ChartNoAxesCombined,
    ChevronRight,
    ShieldCheck,
} from 'lucide-react';
import newsArticles from '../data/newsArticles';
import api from '../services/api';
import '../styles/Home.css';

const features = [
    {
        icon: AudioLines,
        number: '01',
        title: 'Ascultă ce se întâmplă în stup',
        text: 'Încarcă o înregistrare audio și folosește analiza AI ca sprijin pentru evaluarea stării coloniei.',
        tone: 'gold',
    },
    {
        icon: BellRing,
        number: '02',
        title: 'Află când e nevoie să intervii',
        text: 'Primește alerte pentru stări incerte sau pentru posibila lipsă a mătcii și urmărește rezolvarea lor.',
        tone: 'rose',
    },
    {
        icon: ChartNoAxesCombined,
        number: '03',
        title: 'Păstrează istoricul la un loc',
        text: 'Înregistrează inspecții, tratamente și recolte, apoi revino la istoricul fiecărui stup.',
        tone: 'green',
    },
];

const waveform = [18, 30, 22, 42, 26, 52, 34, 61, 27, 47, 21, 38, 55, 29, 44, 20, 34, 48, 25, 39, 18, 31, 45, 23, 36, 18];

export default function Home() {
    const latestNews = newsArticles.slice(0, 3);
    const [isAuthenticated, setIsAuthenticated] = useState(null);

    useEffect(() => {
        let isCurrent = true;

        api.get('/users/me')
            .then(() => {
                if (isCurrent) setIsAuthenticated(true);
            })
            .catch(() => {
                if (isCurrent) setIsAuthenticated(false);
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    return (
        <main className="home-page">
            <section className="home-hero">
                <div className="home-hero__content">
                    <div className="home-eyebrow"><span /> Apicultură cu mai multă claritate</div>
                    <h1>Ai grijă de stupi.<br /><em>Înțelege</em> ce îți spun.</h1>
                    <p className="home-hero__lead">
                        BeeHealth aduce împreună analiza audio cu AI, alertele și istoricul stupinei,
                        ca să ai informațiile importante într-un singur loc.
                    </p>
                    <div className="home-hero__actions">
                        <Link
                            className="home-button home-button--honey"
                            to={isAuthenticated ? '/dashboard' : '/register'}
                        >
                            {isAuthenticated ? 'Mergi la panou' : 'Începe cu BeeHealth'} <ArrowRight size={17} />
                        </Link>
                        <a className="home-text-link" href="#features">
                            Descoperă funcțiile <ChevronRight size={16} />
                        </a>
                    </div>
                    <div className="home-hero__proof">
                        <span><ShieldCheck size={16} /> Datele stupinei tale, într-un singur loc</span>
                        <span><Activity size={16} /> AI ca sprijin pentru decizii</span>
                    </div>
                </div>

                <div className="home-hero__visual" aria-label="Previzualizare ilustrativă a unei analize audio">
                    <div className="hero-orbit hero-orbit--one" />
                    <div className="hero-orbit hero-orbit--two" />
                    <div className="preview-card">
                        <div className="preview-card__head">
                            <div>
                                <span className="preview-label">PREZENTARE</span>
                                <h2>Analiză audio</h2>
                            </div>
                            <span className="preview-card__icon"><AudioLines size={20} /></span>
                        </div>
                        <div className="preview-wave" aria-hidden="true">
                            {waveform.map((height, index) => (
                                <span key={index} style={{ height: `${height}px` }} />
                            ))}
                        </div>
                        <div className="preview-card__divider" />
                        <div className="preview-result">
                            <span className="preview-result__dot" />
                            <div>
                                <small>REZULTAT EXEMPLIFICATIV</small>
                                <strong>Stare incertă</strong>
                            </div>
                            <span className="preview-result__confidence">46%</span>
                        </div>
                        <p className="preview-card__note">Rezultatul AI este un semnal pentru verificare, nu înlocuiește inspecția apicultorului.</p>
                    </div>
                    <div className="hero-note hero-note--top"><span className="hero-note__icon"><BellRing size={15} /></span><span><b>Alerte clare</b><small>când contează</small></span></div>
                    <div className="hero-note hero-note--bottom"><span className="hero-note__icon hero-note__icon--green"><BookOpen size={15} /></span><span><b>Istoric complet</b><small>pentru fiecare stup</small></span></div>
                    <div className="hero-honeycomb" aria-hidden="true">✳</div>
                </div>
            </section>

            <section className="home-features" id="features">
                <div className="home-section-heading">
                    <div>
                        <span className="home-kicker">UNELTE PENTRU APICULTOR</span>
                        <h2>Tot ce contează,<br /><em>la îndemână.</em></h2>
                    </div>
                    <p>De la prima analiză până la istoricul intervențiilor, BeeHealth te ajută să păstrezi o imagine clară asupra stupinei.</p>
                </div>

                <div className="feature-grid">
                    {features.map(({ icon: Icon, number, title, text, tone }) => (
                        <article className="feature-card" key={number}>
                            <div className={`feature-card__icon feature-card__icon--${tone}`}><Icon size={22} /></div>
                            <span className="feature-card__number">{number}</span>
                            <h3>{title}</h3>
                            <p>{text}</p>
                            <Link to={isAuthenticated ? '/dashboard' : '/register'} className="feature-card__link">
                                Vezi cum funcționează <ArrowRight size={15} />
                            </Link>
                        </article>
                    ))}
                </div>
            </section>

            <section className="home-how">
                <div className="home-how__intro">
                    <span className="home-kicker">UN FLUX SIMPLU</span>
                    <h2>De la semnal<br />la <em>acțiune.</em></h2>
                    <p>Tehnologia îți organizează informațiile; tu rămâi cel care cunoaște și îngrijește colonia.</p>
                    <Link to={isAuthenticated ? '/dashboard' : '/register'} className="home-text-link">
                        {isAuthenticated ? 'Deschide panoul' : 'Creează-ți contul'} <ArrowRight size={16} />
                    </Link>
                </div>
                <div className="steps-list">
                    <article className="step-item"><span>01</span><div><h3>Înregistrează sau încarcă sunetul</h3><p>Asociază analiza cu un stup ori testează rapid un fișier audio.</p></div><AudioLines size={21} /></article>
                    <article className="step-item"><span>02</span><div><h3>Vezi rezultatul și alerta</h3><p>Statusul și nivelul de încredere te ajută să identifici ce merită verificat.</p></div><BellRing size={21} /></article>
                    <article className="step-item"><span>03</span><div><h3>Notează inspecția și intervenția</h3><p>Păstrează observațiile în istoricul stupului pentru următoarea vizită.</p></div><BookOpen size={21} /></article>
                </div>
            </section>

            <section className="home-news-preview" id="news">
                <div className="home-section-heading home-section-heading--news">
                    <div>
                        <span className="home-kicker">DIN LUMEA ALBINELOR</span>
                        <h2>Noutăți pentru<br /><em>apicultori.</em></h2>
                    </div>
                    <Link to="/news" className="home-text-link">Vezi selecția <ArrowRight size={16} /></Link>
                </div>
                <div className="news-preview-grid">
                    {latestNews.map((article) => (
                        <article className="news-preview-card" key={article.id}>
                            <div className={`news-preview-card__stripe news-preview-card__stripe--${article.tone}`} />
                            <div className="news-preview-card__meta"><span>{article.category}</span><time dateTime={article.date}>{article.dateLabel}</time></div>
                            <h3>{article.title}</h3>
                            <p>{article.excerpt}</p>
                            <a href={article.url} target="_blank" rel="noreferrer">Citește la {article.source} <ArrowRight size={14} /></a>
                        </article>
                    ))}
                </div>
            </section>

            {isAuthenticated === false && (
                <section className="home-final-cta">
                    <div className="home-final-cta__mark"><Activity size={25} /></div>
                    <div><span className="home-kicker">BEEHEALTH</span><h2>Mai multă grijă.<br />Mai multă <em>claritate.</em></h2></div>
                    <Link className="home-button home-button--dark" to="/register">Creează un cont <ArrowRight size={17} /></Link>
                </section>
            )}
        </main>
    );
}