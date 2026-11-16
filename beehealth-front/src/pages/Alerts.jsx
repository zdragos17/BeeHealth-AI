import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    Bell,
    CheckCircle2,
    Loader2,
    RefreshCw
} from 'lucide-react';
import api from '../services/api';

export default function Alerts() {
    const navigate = useNavigate();

    const [alerts, setAlerts] = useState([]);
    const [filter, setFilter] = useState('active');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [resolveTarget, setResolveTarget] = useState(null);
    const [resolutionNotes, setResolutionNotes] = useState('');
    const [queenSpotted, setQueenSpotted] = useState('');
    const [broodFrames, setBroodFrames] = useState('');
    const [healthStatus, setHealthStatus] = useState('SĂNĂTOS');
    const [resolving, setResolving] = useState(false);

    const loadAlerts = async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get('/alerts');
            setAlerts(response.data);
        } catch (err) {
            console.error('Nu am putut încărca alertele:', err);
            setError(
                'Nu am putut încărca alertele. Verifică dacă backendul rulează.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAlerts();
    }, []);

    const visibleAlerts = useMemo(() => {
        const filteredAlerts = alerts.filter((alert) => {
            if (filter === 'active') return !alert.resolved;
            if (filter === 'resolved') return alert.resolved;
            return true;
        });

        return filteredAlerts.sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );
    }, [alerts, filter]);

    const openResolveModal = (alert) => {
        setResolveTarget(alert);
        setResolutionNotes('');
        setQueenSpotted('');
        setBroodFrames('');
        setHealthStatus('SĂNĂTOS');
        setError('');
    };

    const closeResolveModal = () => {
        if (resolving) return;

        setResolveTarget(null);
        setResolutionNotes('');
        setQueenSpotted('');
        setBroodFrames('');
        setHealthStatus('SĂNĂTOS');
    };

    const confirmResolveAlert = async (event) => {
        event.preventDefault();

        if (!resolutionNotes.trim()) {
            setError('Adaugă observații despre verificarea stupului.');
            return;
        }

        if (queenSpotted === '') {
            setError('Selectează dacă ai văzut matca.');
            return;
        }

        if (broodFrames === '' || Number(broodFrames) < 0) {
            setError('Introdu numărul de rame cu puiet.');
            return;
        }

        setResolving(true);
        setError('');

        try {
            await api.post(
                `/analytics/alerts/${resolveTarget.id}/resolve`,
                null,
                {
                    params: {
                        notes: resolutionNotes.trim(),
                        queenSpotted,
                        broodFrames: Number(broodFrames),
                        healthStatus
                    }
                }
            );

            setResolveTarget(null);
            setResolutionNotes('');
            setQueenSpotted('');
            setBroodFrames('');
            await loadAlerts();
        } catch (err) {
            console.error('Nu am putut rezolva alerta:', err);
            setError(
                'Alerta nu a putut fi rezolvată. Verifică dacă backendul a fost actualizat și încearcă din nou.'
            );
        } finally {
            setResolving(false);
        }
    };

    const formatDate = (date) => {
        if (!date) return 'Dată necunoscută';
        return new Date(date).toLocaleString('ro-RO');
    };

    const getSeverityStyle = (severity) => {
        if (severity === 'CRITICAL') {
            return 'bg-red-100 text-red-800';
        }

        return 'bg-amber-100 text-amber-800';
    };

    return (
        <div className="bee-workspace min-h-screen bg-gray-50 p-6">
            <div className="mx-auto max-w-5xl">
                <div className="mb-8 flex items-center justify-between gap-4">
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="flex items-center gap-2 font-medium text-gray-500 transition hover:text-amber-600"
                    >
                        <ArrowLeft className="h-5 w-5" />
                        Înapoi la Dashboard
                    </button>

                    <button
                        onClick={loadAlerts}
                        disabled={loading}
                        className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                    >
                        <RefreshCw className="h-4 w-4" />
                        Reîncarcă
                    </button>
                </div>

                <div className="mb-6 flex items-center gap-3">
                    <div className="rounded-xl bg-red-100 p-3 text-red-600">
                        <Bell className="h-7 w-7" />
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">
                            Alerte
                        </h1>
                        <p className="text-sm text-gray-500">
                            Alertele generate de analizele stupilor.
                        </p>
                    </div>
                </div>

                <div className="mb-6 flex flex-wrap gap-2">
                    {[
                        { value: 'active', label: 'Active' },
                        { value: 'resolved', label: 'Rezolvate' },
                        { value: 'all', label: 'Toate' }
                    ].map((item) => (
                        <button
                            key={item.value}
                            onClick={() => setFilter(item.value)}
                            className={`rounded-lg px-4 py-2 font-semibold ${
                                filter === item.value
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-white text-gray-700'
                            }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                {error && !resolveTarget && (
                    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="flex justify-center py-16">
                        <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
                    </div>
                ) : visibleAlerts.length === 0 ? (
                    <div className="rounded-xl border border-dashed bg-white p-10 text-center text-gray-500">
                        Nu există alerte în această categorie.
                    </div>
                ) : (
                    <div className="space-y-4">
                        {visibleAlerts.map((alert) => (
                            <article
                                key={alert.id}
                                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <h2 className="text-lg font-bold text-gray-800">
                                            {alert.alertType || 'Alertă'}
                                            {alert.hive?.identifier
                                                ? ` — ${alert.hive.identifier}`
                                                : alert.hive?.id
                                                    ? ` — Stup #${alert.hive.id}`
                                                    : ''}
                                        </h2>

                                        <p className="mt-2 text-gray-600">
                                            {alert.message}
                                        </p>
                                    </div>

                                    <span
                                        className={`rounded-full px-3 py-1 text-xs font-bold ${getSeverityStyle(alert.severity)}`}
                                    >
                                        {alert.severity || 'WARNING'}
                                    </span>
                                </div>

                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                                    <div className="text-sm text-gray-500">
                                        {formatDate(alert.createdAt)}
                                        <span className="ml-3">
                                            {alert.resolved
                                                ? 'Rezolvată'
                                                : 'Activă'}
                                        </span>
                                    </div>

                                    {!alert.resolved && (
                                        <button
                                            onClick={() =>
                                                openResolveModal(alert)
                                            }
                                            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700"
                                        >
                                            <CheckCircle2 className="h-4 w-4" />
                                            Înregistrează inspecția
                                        </button>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>

            {resolveTarget && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
                    onMouseDown={(event) => {
                        if (
                            event.target === event.currentTarget &&
                            !resolving
                        ) {
                            closeResolveModal();
                        }
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="resolve-alert-title"
                        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
                    >
                        <h2
                            id="resolve-alert-title"
                            className="text-xl font-bold text-gray-900"
                        >
                            Inspecție pentru alertă
                        </h2>

                        <p className="mt-2 text-sm text-gray-600">
                            Completează observațiile făcute la stupul semnalat.
                            După salvare, alerta va fi marcată ca rezolvată și
                            inspecția va apărea în istoricul stupului.
                        </p>

                        {resolveTarget.hive?.id && (
                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        `/hive/${resolveTarget.hive.id}/details`
                                    )
                                }
                                className="mt-3 text-left text-sm font-semibold text-blue-700 hover:text-blue-900"
                            >
                                Deschide pagina stupului pentru alte detalii
                                sau tratament
                            </button>
                        )}

                        <form
                            onSubmit={confirmResolveAlert}
                            className="mt-5 space-y-4"
                        >
                            <div>
                                <label
                                    htmlFor="queenSpotted"
                                    className="mb-2 block text-sm font-semibold text-gray-700"
                                >
                                    Ai văzut matca?
                                </label>

                                <select
                                    id="queenSpotted"
                                    value={queenSpotted}
                                    onChange={(event) =>
                                        setQueenSpotted(event.target.value)
                                    }
                                    className="w-full rounded-lg border border-gray-300 bg-white p-3 text-gray-800"
                                    required
                                >
                                    <option value="">Selectează</option>
                                    <option value="true">Da</option>
                                    <option value="false">Nu</option>
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="broodFrames"
                                    className="mb-2 block text-sm font-semibold text-gray-700"
                                >
                                    Număr rame cu puiet
                                </label>

                                <input
                                    id="broodFrames"
                                    type="number"
                                    min="0"
                                    max="20"
                                    value={broodFrames}
                                    onChange={(event) =>
                                        setBroodFrames(event.target.value)
                                    }
                                    className="w-full rounded-lg border border-gray-300 p-3 text-gray-800"
                                    required
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="healthStatus"
                                    className="mb-2 block text-sm font-semibold text-gray-700"
                                >
                                    Starea de sănătate
                                </label>

                                <select
                                    id="healthStatus"
                                    value={healthStatus}
                                    onChange={(event) =>
                                        setHealthStatus(event.target.value)
                                    }
                                    className="w-full rounded-lg border border-gray-300 bg-white p-3 text-gray-800"
                                >
                                    <option value="SĂNĂTOS">Sănătos</option>
                                    <option value="SUSPECT BOLI">
                                        Suspect boli
                                    </option>
                                    <option value="PUTERNIC PARAZITAT">
                                        Puternic parazitat
                                    </option>
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="resolutionNotes"
                                    className="mb-2 block text-sm font-semibold text-gray-700"
                                >
                                    Observații
                                </label>

                                <textarea
                                    id="resolutionNotes"
                                    rows={4}
                                    value={resolutionNotes}
                                    onChange={(event) =>
                                        setResolutionNotes(event.target.value)
                                    }
                                    placeholder="Ex.: Am verificat puietul și prezența mătcii..."
                                    className="w-full rounded-lg border border-gray-300 p-3 text-gray-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                                    required
                                />
                            </div>

                            {error && (
                                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                    {error}
                                </div>
                            )}

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={closeResolveModal}
                                    disabled={resolving}
                                    className="rounded-lg border border-gray-300 px-4 py-2 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Anulează
                                </button>

                                <button
                                    type="submit"
                                    disabled={
                                        resolving ||
                                        !resolutionNotes.trim() ||
                                        queenSpotted === '' ||
                                        broodFrames === ''
                                    }
                                    className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {resolving
                                        ? 'Se salvează…'
                                        : 'Salvează inspecția'}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}
        </div>
    );
}
