import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Syringe, ClipboardList, Calendar, Activity, Droplets, X as XIcon } from 'lucide-react';
import api from '../services/api';

export default function HiveDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [timeline, setTimeline] = useState([]);
    const [loading, setLoading] = useState(true);

    const [isInspectionModalOpen, setIsInspectionModalOpen] = useState(false);
    const [isTreatmentModalOpen, setIsTreatmentModalOpen] = useState(false);
    const [isHarvestModalOpen, setIsHarvestModalOpen] = useState(false); // Modal nou pt miere

    const getLocalDatetime = () => {
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        return now.toISOString().slice(0, 16);
    };

    const [newInspection, setNewInspection] = useState({ queenSpotted: true, broodFrames: 0, healthStatus: 'SĂNĂTOS', notes: '' });
    const [newTreatment, setNewTreatment] = useState({ treatmentName: '', diseaseTarget: '', dosage: '', applicationDate: getLocalDatetime() });
    const [newHarvest, setNewHarvest] = useState({ productType: 'Miere Salcâm', quantityKg: '', qualityNotes: '', harvestDate: getLocalDatetime() });

    useEffect(() => {
        fetchActivity();
    }, [id]);

    const fetchActivity = async () => {
        setLoading(true);
        try {
            // Aducem acum Inspecțiile, Tratamentele ȘI Recoltele
            const [inspectionsRes, treatmentsRes, harvestsRes] = await Promise.all([
                api.get(`/inspections/hive/${id}`),
                api.get(`/treatments/hive/${id}`),
                api.get(`/harvests/hive/${id}`)
            ]);

            const formattedInspections = inspectionsRes.data.map(item => ({
                ...item, activityType: 'INSPECTION', sortDate: item.inspectionDate
            }));

            const formattedTreatments = treatmentsRes.data.map(item => ({
                ...item, activityType: 'TREATMENT', sortDate: item.applicationDate
            }));

            const formattedHarvests = harvestsRes.data.map(item => ({
                ...item, activityType: 'HARVEST', sortDate: item.harvestDate
            }));

            const combined = [...formattedInspections, ...formattedTreatments, ...formattedHarvests]
                .sort((a, b) => new Date(b.sortDate) - new Date(a.sortDate));

            setTimeline(combined);
        } catch (error) {
            console.error("Eroare la aducerea istoricului:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSaveInspection = async (e) => {
        e.preventDefault();
        try {
            const payload = { ...newInspection, broodFrames: parseInt(newInspection.broodFrames) || 0 };
            await api.post(`/inspections/hive/${id}`, payload);
            setIsInspectionModalOpen(false);
            setNewInspection({ queenSpotted: true, broodFrames: 0, healthStatus: 'SĂNĂTOS', notes: '' });
            fetchActivity();
        } catch (error) { alert("Eroare la salvarea inspecției."); }
    };

    const handleSaveTreatment = async (e) => {
        e.preventDefault();
        try {
            await api.post(`/treatments/hive/${id}`, newTreatment);
            setIsTreatmentModalOpen(false);
            setNewTreatment({ treatmentName: '', diseaseTarget: '', dosage: '', applicationDate: getLocalDatetime() });
            fetchActivity();
        } catch (error) { alert("Eroare la salvarea tratamentului."); }
    };

    const handleSaveHarvest = async (e) => {
        e.preventDefault();
        try {
            const payload = { ...newHarvest, quantityKg: parseFloat(newHarvest.quantityKg) || 0 };
            await api.post(`/harvests/hive/${id}`, payload);
            setIsHarvestModalOpen(false);
            setNewHarvest({ productType: 'Miere Salcâm', quantityKg: '', qualityNotes: '', harvestDate: getLocalDatetime() });
            fetchActivity();
        } catch (error) { alert("Eroare la salvarea recoltei."); }
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'Dată necunoscută';
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('ro-RO', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);
    };

    return (
        <div className="bee-workspace min-h-screen bg-gray-50 p-6 relative">
            <div className="max-w-4xl mx-auto">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-amber-600 font-medium transition">
                        <ArrowLeft className="w-5 h-5" /> Înapoi
                    </button>
                    <div className="flex flex-wrap gap-2">
                        <button onClick={() => setIsHarvestModalOpen(true)} className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition">
                            <Droplets className="w-5 h-5" /> Adaugă Recoltă
                        </button>
                        <button onClick={() => setIsInspectionModalOpen(true)} className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition">
                            <ClipboardList className="w-5 h-5" /> Adaugă Inspecție
                        </button>
                        <button onClick={() => setIsTreatmentModalOpen(true)} className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition">
                            <Syringe className="w-5 h-5" /> Adaugă Tratament
                        </button>
                    </div>
                </div>

                <h2 className="text-2xl font-bold text-gray-800 mb-6">Fișă Stup #{id} - Istoric Intervenții</h2>

                {loading ? (
                    <div className="text-center py-10 text-gray-500">Se încarcă istoricul...</div>
                ) : timeline.length === 0 ? (
                    <div className="bg-white border-2 border-dashed border-gray-300 rounded-xl p-12 text-center">
                        <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-bold text-gray-800">Nicio activitate înregistrată.</h3>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {timeline.map((item, index) => {
                            // Configurăm culorile în funcție de tipul activității
                            let colorClass = 'bg-blue-500';
                            let bgLightClass = 'bg-blue-50 text-blue-600';
                            let Icon = ClipboardList;
                            let title = 'Inspecție de rutină';

                            if (item.activityType === 'TREATMENT') {
                                colorClass = 'bg-emerald-500';
                                bgLightClass = 'bg-emerald-50 text-emerald-600';
                                Icon = Syringe;
                                title = `Tratament: ${item.treatmentName}`;
                            } else if (item.activityType === 'HARVEST') {
                                colorClass = 'bg-amber-500';
                                bgLightClass = 'bg-amber-50 text-amber-600';
                                Icon = Droplets;
                                title = `Recoltă: ${item.productType}`;
                            }

                            return (
                                <div key={index} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex gap-4 relative overflow-hidden hover:shadow-md transition">
                                    <div className={`absolute left-0 top-0 bottom-0 w-2 ${colorClass}`}></div>
                                    <div className={`p-3 rounded-full h-fit ${bgLightClass}`}><Icon className="w-6 h-6" /></div>

                                    <div className="flex-1">
                                        <div className="flex flex-col md:flex-row md:justify-between md:items-start mb-2 gap-2">
                                            <h3 className="font-bold text-lg text-gray-800">{title}</h3>
                                            <div className="flex items-center gap-1 text-sm font-medium text-gray-500 bg-gray-100 px-3 py-1 rounded-full whitespace-nowrap">
                                                <Calendar className="w-4 h-4" /> {formatDate(item.sortDate)}
                                            </div>
                                        </div>

                                        {/* Randare condiționată în funcție de tip */}
                                        {item.activityType === 'INSPECTION' && (
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                                                <div><span className="text-xs text-gray-500 block">Matcă vizibilă</span><span className={`font-bold ${item.queenSpotted ? 'text-green-600' : 'text-red-600'}`}>{item.queenSpotted ? 'DA' : 'NU'}</span></div>
                                                <div><span className="text-xs text-gray-500 block">Rame puiet</span><span className="font-bold">{item.broodFrames}</span></div>
                                                <div><span className="text-xs text-gray-500 block">Sănătate generală</span><span className="font-bold">{item.healthStatus}</span></div>
                                                <div><span className="text-xs text-gray-500 block">Notițe</span><span className="text-sm italic">{item.notes || '-'}</span></div>
                                            </div>
                                        )}

                                        {item.activityType === 'TREATMENT' && (
                                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                                                <div><span className="text-xs text-gray-500 block">Țintă boală/parazit</span><span className="font-bold">{item.diseaseTarget}</span></div>
                                                <div><span className="text-xs text-gray-500 block">Dozaj</span><span className="font-bold">{item.dosage}</span></div>
                                            </div>
                                        )}

                                        {item.activityType === 'HARVEST' && (
                                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                                                <div><span className="text-xs text-gray-500 block">Cantitate extrasă</span><span className="font-bold text-lg">{item.quantityKg} kg</span></div>
                                                <div className="col-span-2"><span className="text-xs text-gray-500 block">Detalii / Calitate</span><span className="text-sm italic">{item.qualityNotes || '-'}</span></div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Modal INSPECȚIE */}
            {isInspectionModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl animate-fade-in-up">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold">Adaugă Inspecție</h3>
                            <button onClick={() => setIsInspectionModalOpen(false)}><XIcon className="w-6 h-6 text-gray-400 hover:text-red-500" /></button>
                        </div>
                        <form onSubmit={handleSaveInspection} className="space-y-4">
                            <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-lg border hover:bg-gray-100 transition">
                                <input type="checkbox" id="queen" checked={newInspection.queenSpotted} onChange={e => setNewInspection({...newInspection, queenSpotted: e.target.checked})} className="w-5 h-5 text-blue-500 rounded cursor-pointer" />
                                <label htmlFor="queen" className="font-medium text-gray-700 cursor-pointer">Matca a fost identificată vizual</label>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Rame cu puiet</label>
                                <input type="number" min="0" max="20" required value={newInspection.broodFrames} onChange={e => setNewInspection({...newInspection, broodFrames: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Stare de sănătate</label>
                                <select value={newInspection.healthStatus} onChange={e => setNewInspection({...newInspection, healthStatus: e.target.value})} className="w-full p-2 border rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-none">
                                    <option value="SĂNĂTOS">Sănătos</option>
                                    <option value="SUSPECT BOLI">Suspect Boli</option>
                                    <option value="PUTERNIC PARAZITAT">Puternic Parazitat</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Observații</label>
                                <textarea value={newInspection.notes} onChange={e => setNewInspection({...newInspection, notes: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" rows="3"></textarea>
                            </div>
                            <button type="submit" className="w-full py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition mt-2">Salvează Inspecția</button>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal TRATAMENT */}
            {isTreatmentModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl animate-fade-in-up">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold">Adaugă Tratament / Hrănire</h3>
                            <button onClick={() => setIsTreatmentModalOpen(false)}><XIcon className="w-6 h-6 text-gray-400 hover:text-red-500" /></button>
                        </div>
                        <form onSubmit={handleSaveTreatment} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nume Produs</label>
                                <input type="text" required value={newTreatment.treatmentName} onChange={e => setNewTreatment({...newTreatment, treatmentName: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Țintă boală/parazit</label>
                                <input type="text" required value={newTreatment.diseaseTarget} onChange={e => setNewTreatment({...newTreatment, diseaseTarget: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Dozaj</label>
                                <input type="text" required value={newTreatment.dosage} onChange={e => setNewTreatment({...newTreatment, dosage: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Data și ora administrării</label>
                                <input type="datetime-local" required value={newTreatment.applicationDate} onChange={e => setNewTreatment({...newTreatment, applicationDate: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
                            </div>
                            <button type="submit" className="w-full py-3 bg-emerald-500 text-white rounded-lg font-bold hover:bg-emerald-600 transition mt-2">Salvează Tratamentul</button>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal RECOLTĂ MIERE */}
            {isHarvestModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl animate-fade-in-up">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold">Adaugă Recoltă</h3>
                            <button onClick={() => setIsHarvestModalOpen(false)}><XIcon className="w-6 h-6 text-gray-400 hover:text-red-500" /></button>
                        </div>
                        <form onSubmit={handleSaveHarvest} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Tip Produs (Miere / Polen)</label>
                                <input type="text" required value={newHarvest.productType} onChange={e => setNewHarvest({...newHarvest, productType: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-amber-500 outline-none" placeholder="Ex: Miere Salcâm, Miere Polifloră..." />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Cantitate extrasă (kg)</label>
                                <input type="number" step="0.1" min="0.1" required value={newHarvest.quantityKg} onChange={e => setNewHarvest({...newHarvest, quantityKg: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-amber-500 outline-none" placeholder="Ex: 15.5" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Detalii / Calitate</label>
                                <textarea value={newHarvest.qualityNotes} onChange={e => setNewHarvest({...newHarvest, qualityNotes: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-amber-500 outline-none" rows="2" placeholder="Ex: Culoare deschisă, umiditate 17%..."></textarea>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Data și ora extracției</label>
                                <input type="datetime-local" required value={newHarvest.harvestDate} onChange={e => setNewHarvest({...newHarvest, harvestDate: e.target.value})} className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-amber-500 outline-none" />
                            </div>
                            <button type="submit" className="w-full py-3 bg-amber-500 text-white rounded-lg font-bold hover:bg-amber-600 transition mt-2">Salvează Recolta</button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
