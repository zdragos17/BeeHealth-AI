import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Box, Activity, Plus, Loader2, X, AlertTriangle, CheckCircle2, HelpCircle, Droplets, Pencil, Trash2 } from 'lucide-react';
import api from '../services/api';
import { connectToAlerts } from '../services/notifications';

export default function HiveList() {
    const { id } = useParams(); // Acesta este apiaryId (ID-ul stupinei)
    const navigate = useNavigate();

    const [hives, setHives] = useState([]);
    const [loading, setLoading] = useState(true);

    // Stare pentru calculul total (Custom Query-ul tău din Spring Boot)
    const [totalHarvest, setTotalHarvest] = useState(0);
    const currentYear = new Date().getFullYear();

    // Stări pentru UI
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newHive, setNewHive] = useState({ identifier: '', queenStatus: 'NORMAL' });
    const [editingHive, setEditingHive] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [savingHive, setSavingHive] = useState(false);
    const [pageError, setPageError] = useState('');

    // Stări pentru AI
    const [analyzingHiveId, setAnalyzingHiveId] = useState(null);
    const [aiResultModal, setAiResultModal] = useState(null);

    useEffect(() => {
        fetchHives();
        fetchTotalHarvest();
    }, [id]);

    useEffect(() => {
        const disconnect = connectToAlerts(null, (update) => {
            if (!update || update.hiveId == null) return;
            const targetId = Number(update.hiveId);

            setHives((prevHives) =>
                prevHives.map((hive) =>
                    Number(hive.id) === targetId
                        ? { ...hive, queenStatus: update.status }
                        : hive
                )
            );
        });

        return () => {
            disconnect?.();
        };
    }, []);

    const fetchHives = () => {
        api.get(`/hives/apiary/${id}`)
            .then(res => { setHives(res.data); setLoading(false); })
            .catch(err => { console.error(err); setLoading(false); });
    };

    // Apelăm endpoint-ul nou creat care folosește Custom Query-ul din Java
    const fetchTotalHarvest = () => {
        api.get(`/harvests/apiary/${id}/total/${currentYear}`)
            .then(res => { setTotalHarvest(res.data || 0); })
            .catch(err => console.error("Nu am putut aduce producția totală:", err));
    };

    const openCreateForm = () => {
        setEditingHive(null);
        setNewHive({ identifier: '', queenStatus: 'NORMAL' });
        setPageError('');
        setIsModalOpen(true);
    };

    const openEditForm = (hive) => {
        setEditingHive(hive);
        setNewHive({
            identifier: hive.identifier ?? '',
            queenStatus: hive.queenStatus ?? 'NORMAL',
        });
        setPageError('');
        setIsModalOpen(true);
    };

    const closeHiveForm = () => {
        setIsModalOpen(false);
        setEditingHive(null);
        setNewHive({ identifier: '', queenStatus: 'NORMAL' });
    };

    const handleSaveHive = async (e) => {
        e.preventDefault();
        setSavingHive(true);
        setPageError('');

        try {
            if (editingHive) {
                const response = await api.put(`/hives/${editingHive.id}`, {
                    identifier: newHive.identifier.trim(),
                    queenStatus: newHive.queenStatus,
                });

                setHives((current) =>
                    current.map((hive) =>
                        hive.id === editingHive.id ? response.data : hive
                    )
                );
            } else {
                const response = await api.post('/hives', {
                    identifier: newHive.identifier.trim(),
                    queenStatus: newHive.queenStatus,
                    apiary: { id: Number(id) },
                });

                setHives((current) => [...current, response.data]);
            }

            closeHiveForm();
        } catch (err) {
            console.error('Nu am putut salva stupul:', err);
            setPageError('Stupul nu a putut fi salvat. Verifică datele și încearcă din nou.');
        } finally {
            setSavingHive(false);
        }
    };

    const handleDeleteHive = async () => {
        if (!deleteTarget) return;

        setPageError('');

        try {
            await api.delete(`/hives/${deleteTarget.id}`);
            setHives((current) =>
                current.filter((hive) => hive.id !== deleteTarget.id)
            );
            setDeleteTarget(null);
        } catch (err) {
            console.error('Nu am putut șterge stupul:', err);
            setPageError(
                'Stupul nu poate fi șters deoarece are probabil alerte, inspecții sau alte date asociate.'
            );
            setDeleteTarget(null);
        }
    };

    const handleAudioUpload = async (hiveId, e) => {
        const file = e.target.files[0];
        if (!file) return;

        const currentHive = hives.find(h => h.id === hiveId);
        const formData = new FormData();
        formData.append("file", file);

        setAnalyzingHiveId(hiveId);

        try {
            const response = await api.post(`/hives/${hiveId}/analyze-audio`, formData);
            const data = response.data;
            const probOrfan = (data.confidence ?? 0) * 100;
            const newQueenStatus = data.status;

            setAiResultModal({
                isError: false,
                hiveIdentifier: currentHive.identifier,
                status: newQueenStatus,
                confidence: probOrfan.toFixed(1)
            });

            setHives(prevHives =>
                prevHives.map(hive =>
                    hive.id === hiveId
                        ? { ...hive, queenStatus: newQueenStatus }
                        : hive
                )
            );
        } catch (err) {
            console.error("Eroare upload:", err);
            setAiResultModal({ isError: true, message: "Nu s-a putut contacta rețeaua neurală. Verifică dacă serverul rulează." });
        } finally {
            setAnalyzingHiveId(null);
            e.target.value = null;
        }
    };

    const handlePiLiveCapture = async (hive) => {
        setAnalyzingHiveId(hive.id);
        try {
            // 1. Trimitem comanda către backend (Pi-ul o preia în max 2s și înregistrează 5s)
            await api.post(`/hives/${hive.id}/trigger-pi-record`);

            // 2. Așteptăm ~8.5 secunde (2s polling + 5s înregistrare + 1.5s inferență CNN)
            await new Promise(resolve => setTimeout(resolve, 8500));

            // 3. Reîncărcăm stupii pentru a prelua noua stare salvată în DB
            const res = await api.get(`/hives/apiary/${id}`);
            setHives(res.data);
            const updatedHive = res.data.find(h => h.id === hive.id);

            setAiResultModal({
                isError: false,
                hiveIdentifier: hive.identifier,
                status: updatedHive?.queenStatus || 'NORMAL',
                confidence: 'Live Pi (5s)'
            });
        } catch (err) {
            console.error('Eroare captură Pi:', err);
            setAiResultModal({
                isError: true,
                message: 'Nu s-a putut comunica cu Raspberry Pi. Verifică dacă scriptul IoT rulează.'
            });
        } finally {
            setAnalyzingHiveId(null);
        }
    };

    // UI Helpers
    const getBadgeStyle = (status) => {
        switch(status) {
            case 'ORFAN': return 'bg-red-100 text-red-700 border border-red-200';
            case 'INCERT': return 'bg-amber-100 text-amber-700 border border-amber-200';
            default: return 'bg-green-100 text-green-700 border border-green-200';
        }
    };

    const getAiModalStyle = (status) => {
        switch(status) {
            case 'ORFAN': return { bg: 'bg-red-50', text: 'text-red-700', icon: <AlertTriangle className="w-12 h-12 text-red-500" />, desc: "Atenție! S-a detectat lipsa mătcii." };
            case 'INCERT': return { bg: 'bg-amber-50', text: 'text-amber-700', icon: <HelpCircle className="w-12 h-12 text-amber-500" />, desc: "Zonă gri. Este necesară o inspecție manuală." };
            default: return { bg: 'bg-green-50', text: 'text-green-700', icon: <CheckCircle2 className="w-12 h-12 text-green-500" />, desc: "Colonia este stabilă și sănătoasă." };
        }
    };

    return (
        <div className="bee-workspace min-h-screen bg-gray-50 p-6 relative">
            <div className="max-w-5xl mx-auto">
                {/* Header */}
                <div className="flex justify-between items-center mb-8">
                    <button onClick={() => navigate('/apiaries')} className="flex items-center gap-2 text-gray-500 hover:text-amber-600 font-medium transition">
                        <ArrowLeft className="w-5 h-5" /> Înapoi la Stupine
                    </button>
                    <button onClick={openCreateForm} className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition">
                        <Plus className="w-5 h-5" /> Adaugă Stup
                    </button>
                </div>

                <h2 className="text-2xl font-bold text-gray-800 mb-6">Management Stupi</h2>

                {pageError && (
                    <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700">
                        {pageError}
                    </div>
                )}

                {/* Dashboard: Aici afișăm rezultatul Custom Query-ului tău */}
                {!loading && (
                    <div className="bg-gradient-to-r from-amber-500 to-amber-600 rounded-2xl p-6 mb-8 text-white shadow-lg flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="bg-white/20 p-4 rounded-xl backdrop-blur-sm">
                                <Droplets className="w-8 h-8 text-white" />
                            </div>
                            <div>
                                <h3 className="text-amber-100 font-medium text-sm uppercase tracking-wide">Recoltă Totală Stupină ({currentYear})</h3>
                                <p className="text-3xl font-black">{totalHarvest} kg miere</p>
                            </div>
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-amber-500" /></div>
                ) : hives.length === 0 ? (
                    <div className="bg-white border-2 border-dashed border-gray-300 rounded-xl p-12 text-center">
                        <Box className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-bold text-gray-800">Această stupină nu are încă stupi.</h3>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-4 gap-4">
                        {hives.map(hive => (
                            <div key={hive.id} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm hover:border-amber-400 transition flex flex-col">
                                <div className="flex justify-between items-center mb-3">
                                    <Box className="w-8 h-8 text-amber-500" />
                                    <div className="flex items-center gap-2">
                                        <span className={`text-xs font-bold px-2 py-1 rounded-full ${getBadgeStyle(hive.queenStatus)}`}>
                                            {hive.queenStatus || 'NORMAL'}
                                        </span>
                                        <button
                                            type="button"
                                            title="Editează stupul"
                                            aria-label={`Editează stupul ${hive.identifier}`}
                                            onClick={() => openEditForm(hive)}
                                            className="p-2 rounded-lg text-blue-600 hover:bg-blue-50"
                                        >
                                            <Pencil className="w-4 h-4" />
                                        </button>
                                        <button
                                            type="button"
                                            title="Șterge stupul"
                                            aria-label={`Șterge stupul ${hive.identifier}`}
                                            onClick={() => setDeleteTarget(hive)}
                                            className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                                <h3
                                    onClick={() => navigate(`/hive/${hive.id}/details`)}
                                    className="text-lg font-bold cursor-pointer hover:text-amber-600 transition"
                                >
                                    Stup #{hive.identifier}
                                </h3>
                                <p
                                    className="text-xs text-gray-500 mb-3 cursor-pointer hover:text-amber-600"
                                    onClick={() => navigate(`/hive/${hive.id}/details`)}
                                >
                                    (Apasă pentru istoric / recoltă)
                                </p>
                                <p className="text-xs text-gray-500 mt-2 flex items-center gap-1 flex-grow">
                                    <Activity className="w-4 h-4" /> Ultima analiză: Azi
                                </p>

                                <div className="mt-4 pt-4 border-t border-gray-100">
                                    {analyzingHiveId === hive.id ? (
                                        <div className="flex items-center justify-center gap-2 w-full py-2 bg-gray-100 text-gray-600 rounded-lg font-medium">
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            {hive.raspberryConnected ? 'Captez live (Pi)...' : 'Se analizează...'}
                                        </div>
                                    ) : hive.raspberryConnected ? (
                                        <button
                                            type="button"
                                            onClick={() => handlePiLiveCapture(hive)}
                                            className="flex items-center justify-center gap-2 w-full py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg font-medium hover:bg-emerald-100 transition"
                                        >
                                            <Activity className="w-4 h-4" /> AI Audio (Live Pi)
                                        </button>
                                    ) : (
                                        <label className="flex items-center justify-center gap-2 w-full py-2 bg-blue-50 text-blue-600 rounded-lg font-medium cursor-pointer hover:bg-blue-100 transition">
                                            <Activity className="w-4 h-4" /> AI Audio (.wav)
                                            <input type="file" accept=".wav,.mp3" className="hidden" onChange={(e) => handleAudioUpload(hive.id, e)} />
                                        </label>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Restul modalelor (Creare Stup, Rezultat AI) rămân la fel */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl animate-fade-in-up">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold">{editingHive ? 'Editează Stupul' : 'Adaugă Stup Nou'}</h3>
                            <button onClick={closeHiveForm} className="text-gray-400 hover:text-red-500"><X className="w-6 h-6" /></button>
                        </div>
                        <form onSubmit={handleSaveHive} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Identificator / Număr</label>
                                <input type="text" required value={newHive.identifier} onChange={e => setNewHive({...newHive, identifier: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-amber-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Starea inițială</label>
                                <select value={newHive.queenStatus} onChange={e => setNewHive({...newHive, queenStatus: e.target.value})} className="w-full p-2 border rounded-lg bg-white">
                                    <option value="NORMAL">Normal</option>
                                    <option value="ORFAN">Orfan</option>
                                    <option value="INCERT">Incert</option>
                                </select>
                            </div>
                            <button type="submit" disabled={savingHive} className="w-full py-2 mt-4 bg-amber-500 text-white rounded-lg font-bold hover:bg-amber-600 transition disabled:opacity-60">
                                {savingHive ? 'Se salvează...' : editingHive ? 'Salvează modificările' : 'Salvează Stupul'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {deleteTarget && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
                        <h3 className="text-xl font-bold text-gray-800">Ștergi stupul?</h3>
                        <p className="text-gray-600 mt-3">
                            Confirmi ștergerea stupului „{deleteTarget.identifier}”?
                        </p>
                        <div className="flex justify-end gap-3 mt-6">
                            <button
                                type="button"
                                onClick={() => setDeleteTarget(null)}
                                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                            >
                                Anulează
                            </button>
                            <button
                                type="button"
                                onClick={handleDeleteHive}
                                className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700"
                            >
                                Șterge
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {aiResultModal && (
                <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl animate-fade-in-up relative">
                        <button onClick={() => setAiResultModal(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-800 transition">
                            <X className="w-6 h-6" />
                        </button>
                        {aiResultModal.isError ? (
                            <div className="text-center mt-4">
                                <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                                <h3 className="text-xl font-bold text-gray-800 mb-2">Eroare de Sistem</h3>
                                <p className="text-gray-600">{aiResultModal.message}</p>
                            </div>
                        ) : (
                            <div className="text-center mt-2">
                                <div className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Raport Analiză: Stup #{aiResultModal.hiveIdentifier}</div>
                                <div className={`inline-flex p-5 rounded-full mb-4 ${getAiModalStyle(aiResultModal.status).bg}`}>{getAiModalStyle(aiResultModal.status).icon}</div>
                                <h3 className={`text-3xl font-black mb-2 ${getAiModalStyle(aiResultModal.status).text}`}>
                                    {aiResultModal.status === 'INCERT' ? 'STARE INCERTĂ' : `STUP ${aiResultModal.status}`}
                                </h3>
                                <p className="text-gray-600 font-medium mb-6">{getAiModalStyle(aiResultModal.status).desc}</p>
                                <div className="bg-gray-50 rounded-xl p-4 inline-block border border-gray-100">
                                    <div className="text-sm text-gray-500 mb-1">
                                        {typeof aiResultModal.confidence === 'string' && aiResultModal.confidence.includes('Live') ? 'Sursă captură' : 'Probabilitate lipsă matcă'}
                                    </div>
                                    <div className="text-2xl font-bold text-gray-800">
                                        {typeof aiResultModal.confidence === 'string' && aiResultModal.confidence.includes('Live') ? aiResultModal.confidence : `${aiResultModal.confidence}%`}
                                    </div>
                                </div>
                            </div>
                        )}
                        <button onClick={() => setAiResultModal(null)} className="w-full mt-8 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold transition">Închide Rezultatul</button>
                    </div>
                </div>
            )}
        </div>
    );
}