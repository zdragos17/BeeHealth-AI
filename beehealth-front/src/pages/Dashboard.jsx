import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Activity,
    Grid,
    Volume2,
    Cpu,
    Bot,
    Bell,
    BookOpen,
    ChevronRight,
    AlertTriangle,
    HelpCircle,
    CheckCircle2,
    X,
} from 'lucide-react';
import api from '../services/api';
import '../styles/Dashboard.css';

export default function Dashboard() {
    const navigate = useNavigate();

    const [stats, setStats] = useState({
        totalApiaries: 0,
        totalHives: 0,
        orphanHives: 0,
        incertHives: 0
    });

    const [hwModalOpen, setHwModalOpen] = useState(false);
    const [allHives, setAllHives] = useState([]);
    const [selectedHiveId, setSelectedHiveId] = useState('');
    const [linkingHw, setLinkingHw] = useState(false);
    const [connectedHiveLabel, setConnectedHiveLabel] = useState('');
    const [toast, setToast] = useState(null);

    const showToast = (type, message) => {
        setToast({ type, message });
        setTimeout(() => {
            setToast(null);
        }, 3500);
    };

    useEffect(() => {
        api.get('/dashboard/stats')
            .then((response) => setStats(response.data))
            .catch((error) => {
                console.error('Eroare la încărcarea statisticilor:', error);
            });

        api.get('/hives')
            .then((res) => {
                const linked = res.data.find((h) => h.raspberryConnected);
                if (linked) {
                    setConnectedHiveLabel(`Stup #${linked.identifier}`);
                }
            })
            .catch(() => {});
    }, []);

    const openHardwareModal = () => {
        api.get('/hives')
            .then((res) => {
                setAllHives(res.data);
                const linked = res.data.find((h) => h.raspberryConnected);
                if (linked) {
                    setSelectedHiveId(String(linked.id));
                } else if (res.data.length > 0) {
                    setSelectedHiveId(String(res.data[0].id));
                }
                setHwModalOpen(true);
            })
            .catch((err) => {
                console.error('Eroare la încărcarea stupilor:', err);
                showToast('error', 'Nu s-au putut încărca stupii.');
            });
    };

    const handleLinkRaspberry = async (e) => {
        e.preventDefault();
        if (!selectedHiveId) return;
        setLinkingHw(true);
        try {
            await api.post(`/hives/${selectedHiveId}/link-hardware`);
            const chosenHive = allHives.find((h) => String(h.id) === String(selectedHiveId));
            const label = chosenHive ? `Stup #${chosenHive.identifier}` : 'stupul selectat';
            setConnectedHiveLabel(label);
            setHwModalOpen(false);
            showToast('success', `Raspberry Pi asociat cu ${label}.`);
        } catch (err) {
            console.error('Eroare la asocierea modulului hardware:', err);
            showToast('error', 'Eroare la asocierea modulului hardware.');
        } finally {
            setLinkingHw(false);
        }
    };

    return (
        <main className="dashboard-page">
            <div className="dashboard-shell">
                <section className="dashboard-intro">
                    <div>
                        <span className="dashboard-eyebrow">BEEHEALTH · SPAȚIUL TĂU APICOL</span>
                        <h1>Panoul de control</h1>
                        <p>O imagine clară asupra stupinei tale și instrumentele de care ai nevoie, într-un singur loc.</p>
                    </div>
                    <div className="dashboard-intro__mark" aria-hidden="true"><Activity /></div>
                </section>

                <section className="dashboard-overview" aria-label="Rezumatul stupinei">
                    <div className="dashboard-overview__heading">
                        <div>
                            <span className="dashboard-eyebrow">PRIVIRE DE ANSAMBLU</span>
                            <h2>Stupina ta, pe scurt</h2>
                        </div>
                        <div className="dashboard-overview__actions">
                            <button type="button" onClick={() => navigate('/statistics')} className="dashboard-button dashboard-button--dark">
                                Vezi rapoartele <ChevronRight size={17} />
                            </button>
                            <button type="button" onClick={() => navigate('/alerts')} className="dashboard-button dashboard-button--alert">
                                <Bell size={16} /> Alerte
                            </button>
                        </div>
                    </div>

                    <div className="dashboard-stats">
                        {[
                            { label: 'Stupine', value: stats.totalApiaries, icon: Grid, tone: 'gold' },
                            { label: 'Stupi înregistrați', value: stats.totalHives, icon: Activity, tone: 'green' },
                            { label: 'Necesită verificare', value: stats.incertHives || 0, icon: HelpCircle, tone: 'amber' },
                            { label: 'Alerte orfan', value: stats.orphanHives || 0, icon: AlertTriangle, tone: 'red' },
                        ].map(({ label, value, icon: Icon, tone }) => (
                            <article className={`dashboard-stat dashboard-stat--${tone}`} key={label}>
                                <span className="dashboard-stat__icon"><Icon size={19} /></span>
                                <span className="dashboard-stat__label">{label}</span>
                                <strong>{value}</strong>
                            </article>
                        ))}
                    </div>
                </section>

                <section className="dashboard-tools" aria-labelledby="dashboard-tools-title">
                    <div className="dashboard-section-heading">
                        <div>
                            <span className="dashboard-eyebrow">INSTRUMENTE</span>
                            <h2 id="dashboard-tools-title">Cu ce te ajutăm azi?</h2>
                        </div>
                        <p>Alege o funcționalitate pentru a continua.</p>
                    </div>

                    <div className="dashboard-tool-grid">
                        {[
                            { title: 'Analiză rapidă audio', description: 'Încarcă un sunet și verifică starea coloniei cu ajutorul modelului AI.', icon: Volume2, tone: 'honey', action: () => navigate('/ai-analysis'), label: 'Deschide analiza audio' },
                            { title: 'Stupine și stupi', description: 'Gestionează locațiile, coloniile și istoricul intervențiilor.', icon: Grid, tone: 'leaf', action: () => navigate('/apiaries'), label: 'Deschide stupinele' },
                            {
                                title: 'Configurare hardware',
                                description: connectedHiveLabel
                                    ? `Conectat curent la ${connectedHiveLabel}. Apasă pentru a schimba.`
                                    : 'Asociază modulul Raspberry Pi cu un stup pentru captură audio live.',
                                icon: Cpu,
                                tone: 'sage',
                                action: openHardwareModal,
                                label: 'Configurează Raspberry Pi',
                                disabled: false
                            },
                            { title: 'Consultant apicol AI', description: 'Discută despre îngrijirea albinelor și lucrările din stupină.', icon: Bot, tone: 'lavender', action: () => navigate('/ai-consultant'), label: 'Deschide consultantul' },
                            { title: 'Noutăți pentru apicultori', description: 'Citește selecții editoriale despre cercetare, sănătate și mediu.', icon: BookOpen, tone: 'honey', action: () => navigate('/news'), label: 'Deschide noutățile' },
                        ].map(({ title, description, icon: Icon, tone, action, label, disabled }) => (
                            <button
                                type="button"
                                className="dashboard-tool"
                                key={title}
                                onClick={action}
                                aria-label={label}
                                disabled={disabled}
                            >
                                <span className={`dashboard-tool__icon dashboard-tool__icon--${tone}`}><Icon size={23} /></span>
                                <span className="dashboard-tool__copy">
                                    <strong>{title}</strong>
                                    <span>{description}</span>
                                </span>
                                {!disabled && <ChevronRight className="dashboard-tool__arrow" size={18} aria-hidden="true" />}
                                {disabled && <span className="dashboard-tool__soon">În pregătire</span>}
                            </button>
                        ))}
                    </div>
                </section>
            </div>

            {hwModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
                        <h3 className="text-xl font-bold text-gray-800 mb-2">Configurare Raspberry Pi</h3>
                        <p className="text-sm text-gray-600 mb-4">
                            Alege stupul pe care este montat microfonul Raspberry Pi. Când vei apăsa „AI Audio” pe acest stup, sunetul va fi captat live.
                        </p>
                        <form onSubmit={handleLinkRaspberry} className="space-y-4">
                            <select
                                value={selectedHiveId}
                                onChange={(e) => setSelectedHiveId(e.target.value)}
                                className="w-full p-2.5 border rounded-lg bg-white"
                                required
                            >
                                {allHives.map((h) => (
                                    <option key={h.id} value={h.id}>
                                        Stup #{h.identifier} {h.raspberryConnected ? '(Conectat curent)' : ''}
                                    </option>
                                ))}
                            </select>
                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setHwModalOpen(false)}
                                    className="px-4 py-2 border rounded-lg text-gray-600 hover:bg-gray-50 transition"
                                >
                                    Anulează
                                </button>
                                <button
                                    type="submit"
                                    disabled={linkingHw}
                                    className="px-4 py-2 bg-amber-500 text-white rounded-lg font-bold hover:bg-amber-600 transition disabled:opacity-60"
                                >
                                    {linkingHw ? 'Se salvează...' : 'Salvează asocierea'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {toast && (
                <div
                    role="status"
                    className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border transition-all ${
                        toast.type === 'success'
                            ? 'bg-emerald-950 text-emerald-50 border-emerald-700'
                            : 'bg-red-950 text-red-50 border-red-700'
                    }`}
                >
                    {toast.type === 'success' ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                        <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
                    )}
                    <span className="text-sm font-medium">{toast.message}</span>
                    <button
                        type="button"
                        onClick={() => setToast(null)}
                        className="ml-1 text-white/60 hover:text-white transition"
                        aria-label="Închide notificarea"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}
        </main>
    );
}