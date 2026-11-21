import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, ExternalLink, Search } from 'lucide-react';
import newsArticles from '../data/newsArticles';
import api from '../services/api';
import '../styles/News.css';

const categories = ['Toate', ...new Set(newsArticles.map((article) => article.category))];

export default function News() {
    const [activeCategory, setActiveCategory] = useState('Toate');
    const [searchText, setSearchText] = useState('');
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

    const filteredArticles = useMemo(() => {
        const query = searchText.trim().toLocaleLowerCase('ro');

        return newsArticles.filter((article) => {
            const matchesCategory = activeCategory === 'Toate' || article.category === activeCategory;
            const searchableText = `${article.title} ${article.excerpt} ${article.source} ${article.category}`
                .toLocaleLowerCase('ro');
            return matchesCategory && (!query || searchableText.includes(query));
        });
    }, [activeCategory, searchText]);

    const showFeatured = activeCategory === 'Toate' && !searchText.trim() && filteredArticles.length > 0;
    const featuredArticle = showFeatured ? filteredArticles[0] : null;
    const articleList = showFeatured ? filteredArticles.slice(1) : filteredArticles;

    return (
        <main className="news-page">
            <section className="news-hero">
                <div className="news-hero__copy">
                    <span className="news-eyebrow"><BookOpen size={15} /> Jurnal BeeHealth</span>
                    <h1>Ce se întâmplă<br />în lumea <em>albinelor?</em></h1>
                    <p>Idei, cercetări și noutăți apicole selectate pentru cei care au grijă de stupi.</p>
                    <Link className="news-back-link" to="/">Despre BeeHealth <ArrowUpRight size={15} /></Link>
                </div>
                <div className="news-hero__stamp" aria-hidden="true">
                    <span>OBSERVĂ</span><b>•</b><span>ÎNVAȚĂ</span><b>•</b><span>ÎNGRIJEȘTE</span>
                </div>
            </section>

            <section className="news-content" aria-labelledby="news-list-title">
                <div className="news-content__heading">
                    <div>
                        <span className="news-eyebrow">SELECȚIE EDITORIALĂ</span>
                        <h2 id="news-list-title">Noutăți și idei utile</h2>
                    </div>
                    <label className="news-search">
                        <Search size={17} aria-hidden="true" />
                        <span className="sr-only">Caută știri</span>
                        <input
                            type="search"
                            placeholder="Caută în noutăți"
                            value={searchText}
                            onChange={(event) => setSearchText(event.target.value)}
                        />
                    </label>
                </div>

                <div className="news-filters" aria-label="Filtrează știrile după categorie">
                    {categories.map((category) => (
                        <button
                            type="button"
                            key={category}
                            className={`news-filter ${activeCategory === category ? 'is-active' : ''}`}
                            aria-pressed={activeCategory === category}
                            onClick={() => setActiveCategory(category)}
                        >
                            {category}
                        </button>
                    ))}
                </div>

                {featuredArticle && (
                    <article className={`news-featured news-featured--${featuredArticle.tone}`}>
                        <div className="news-featured__art" aria-hidden="true">
                            <div className="news-featured__sun" />
                            <div className="news-featured__hive"><span /><span /><span /></div>
                            <div className="news-featured__caption">BEEHEALTH / BRIEFING 01</div>
                        </div>
                        <div className="news-featured__body">
                            <div className="news-meta">
                                <span className="news-tag">{featuredArticle.category}</span>
                                <time dateTime={featuredArticle.date}>{featuredArticle.dateLabel}</time>
                            </div>
                            <h3>{featuredArticle.title}</h3>
                            <p>{featuredArticle.excerpt}</p>
                            <div className="news-featured__footer">
                                <span>{featuredArticle.source} · {featuredArticle.readTime}</span>
                                <a href={featuredArticle.url} target="_blank" rel="noreferrer">
                                    Deschide articolul <ExternalLink size={15} />
                                </a>
                            </div>
                        </div>
                    </article>
                )}

                {articleList.length > 0 ? (
                    <div className="news-grid">
                        {articleList.map((article) => (
                            <article className="news-card" key={article.id}>
                                <div className={`news-card__top news-card__top--${article.tone}`}>
                                    <span>{article.category}</span>
                                    <BookOpen size={18} />
                                </div>
                                <div className="news-card__body">
                                    <time dateTime={article.date}>{article.dateLabel}</time>
                                    <h3>{article.title}</h3>
                                    <p>{article.excerpt}</p>
                                    <div className="news-card__footer">
                                        <span>{article.source}</span>
                                        <a href={article.url} target="_blank" rel="noreferrer" aria-label={`Citește articolul la ${article.source}`}>
                                            <ExternalLink size={17} />
                                        </a>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                ) : !featuredArticle ? (
                    <div className="news-empty">
                        <Search size={25} />
                        <h3>N-am găsit noutăți pentru filtrul ales.</h3>
                        <p>Schimbă categoria sau încearcă un alt termen de căutare.</p>
                    </div>
                ) : null}

                <p className="news-source-note">
                    Rezumatele sunt în limba română. Datele, cercetările și contextul complet se găsesc în articolele sursă.
                </p>
            </section>

            {isAuthenticated === false && (
                <section className="news-cta">
                    <div>
                        <span className="news-eyebrow">DIN INFORMAȚIE, ÎN ACȚIUNE</span>
                        <h2>Ai grijă de stupina ta<br />cu BeeHealth.</h2>
                    </div>
                    <Link className="home-button home-button--honey" to="/register">Descoperă aplicația <ArrowUpRight size={16} /></Link>
                </section>
            )}
        </main>
    );
}