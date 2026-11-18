import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    Syringe,
    ClipboardList,
    Calendar,
    Activity,
    Droplets,
    Thermometer,
    Cpu,
    RefreshCw,
    X as XIcon
} from 'lucide-react';
import api from '../services/api';

export default function HiveDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [hiveInfo, setHiveInfo] = useState(null);
    const [timeline, setTimeline] = useState([]);
    const [sensorReadings, setSensorReadings] = useState([]);
    const [loading, setLoading] = useState(true);

    // State pentru media temperaturii pe interval ales de utilizator
    const [avgTimeValue, setAvgTimeValue] = useState(24);
    const [avgTimeUnit, setAvgTimeUnit] = useState('hours'); // 'hours' | 'days'
    const [averageTemp, setAverageTemp] = useState(null);
    const [loadingAvg, setLoadingAvg] = useState(false);

    const [isInspectionModalOpen, setIsInspectionModalOpen] = useState(false);
    const [isTreatmentModalOpen, setIsTreatmentModalOpen] = useState(false);
    const [isHarvestModalOpen, setIsHarvestModalOpen] = useState(false);

    const getLocalDatetime = () => {
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        return now.toISOString().slice(0, 16);
    };

    const [newInspection, setNewInspection] = useState({ queenSpotted: true, broodFrames: 0, healthStatus: 'SĂNĂTOS', notes: '' });
    const [newTreatment, setNewTreatment] = useState({ treatmentName: '', diseaseTarget: '', dosage: '', applicationDate: getLocalDatetime() });
    const [newHarvest, setNewHarvest] = useState({ productType: 'Miere Salcâm', quantityKg: '', qualityNotes: '', harvestDate: getLocalDatetime() });

    const isPiConnected = Boolean(hiveInfo?.raspberryConnected);

    useEffect(() => {
        fetchActivity();
    }, [id]);

    useEffect(() => {
        if (isPiConnected) {
            fetchAverageTemp(avgTimeValue, avgTimeUnit);
        }
    }, [id, isPiConnected, avgTimeValue, avgTimeUnit]);

    const fetchAverageTemp = async (val = avgTimeValue, unit = avgTimeUnit) => {
        const numericVal = Math.max(1, parseInt(val, 10) || 1);
        const totalHours = unit === 'days' ? numericVal * 24 : numericVal;
        setLoadingAvg(true);
        try {
            const res = await api.get(`/sensors/hive/${id}/average`, {
                params: { hours: totalHours }
            });
            setAverageTemp(res.data?.averageTemperature ?? null);
        } catch (error) {
            console.error("Eroare la calculul temperaturii medii:", error);
            setAverageTemp(null);
        } finally {
            setLoadingAvg(false);
        }
    };

    const fetchActivity = async () => {
        setLoading(true);
        try {
            const hivesRes = await api.get('/hives');
            const currentHive = (hivesRes.data || []).find(h => String(h.id) === String(id)) || null;
            setHiveInfo(currentHive);

            const isConnected = Boolean(currentHive?.raspberryConnected);

            const [inspectionsRes, treatmentsRes, harvestsRes, sensorsRes] = await Promise.all([
                api.get(`/inspections/hive/${id}`),
                api.get(`/treatments/hive/${id}`),
                api.get(`/harvests/hive/${id}`),
                isConnected ? api.get(`/sensors/hive/${id}`).catch(() => ({ data: [] })) : Promise.resolve({ data: [] })
            ]);

            const sortedSensors = isConnected
                ? [...(sensorsRes.data || [])].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                : [];
            setSensorReadings(sortedSensors);

            if (isConnected) {
                fetchAverageTemp(avgTimeValue, avgTimeUnit);
            }

            const formattedInspections = inspectionsRes.data.map(item => ({
                ...item, activityType: 'INSPECTION', sortDate: item.inspectionDate
            }));

            const formattedTreatments = treatmentsRes.data.map(item => ({
                ...item, activityType: 'TREATMENT', sortDate: item.applicationDate
            }));

            const formattedHarvests = harvestsRes.data.map(item => ({
                ...item, activityType: 'HARVEST', sortDate: item.harvestDate
            }));

            const formattedSensors = sortedSensors.map(item => ({
                ...item, activityType: 'SENSOR', sortDate: item.timestamp
            }));

            const combined = [
                ...formattedInspections,
                ...formattedTreatments,
                ...formattedHarvests,
                ...formattedSensors
            ].sort((a, b) => new Date(b.sortDate) - new Date(a.sortDate));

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

    const latestSensor = sensorReadings[0] || null;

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

                {/* Panoul de telemetrie apare DOAR dacă stupul este legat la Raspberry Pi */}
                {isPiConnected && (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <Cpu className="w-5 h-5 text-indigo-600" />
                                <h3 className="text-lg font-bold text-gray-800">Telemetrie Ambientală (Nod IoT)</h3>
                            </div>
                            <button
                                type="button"
                                onClick={fetchActivity}
                                className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-indigo-600 bg-gray-100 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition"
                            >
                                <RefreshCw className="w-3.5 h-3.5" /> Actualizează
                            </button>
                        </div>

                        {latestSensor ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                {/* 1. Temperatura curentă */}
                                <div className="bg-orange-50/70 border border-orange-100 rounded-xl p-4 flex items-center gap-3">
                                    <div className="p-2.5 bg-orange-100 text-orange-600 rounded-lg">
                                        <Thermometer className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <span className="text-xs text-gray-500 block">Temperatură cuib</span>
                                        <strong className="text-xl font-black text-gray-800">{latestSensor.temperature} °C</strong>
                                    </div>
                                </div>

                                {/* 2. Temperatura medie pe intervalul ales */}
                                <div className="bg-amber-50/70 border border-amber-200/70 rounded-xl p-4 flex flex-col justify-between gap-2">
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="text-xs font-medium text-gray-600">Medie pe:</span>
                                        <div className="flex items-center gap-1">
                                            <input
                                                type="number"
                                                min="1"
                                                max="365"
                                                value={avgTimeValue}
                                                onChange={(e) => setAvgTimeValue(e.target.value)}
                                                className="w-12 px-1.5 py-0.5 text-xs font-bold text-gray-800 bg-white border border-amber-300 rounded focus:outline-none focus:ring-1 focus:ring-amber-500"
                                            />
                                            <select
                                                value={avgTimeUnit}
                                                onChange={(e) => setAvgTimeUnit(e.target.value)}
                                                className="px-1.5 py-0.5 text-xs font-medium text-gray-700 bg-white border border-amber-300 rounded focus:outline-none focus:ring-1 focus:ring-amber-500"
                                            >
                                                <option value="hours">ore</option>
                                                <option value="days">zile</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <strong className="text-xl font-black text-amber-700">
                                            {loadingAvg
                                                ? '...'
                                                : averageTemp !== null
                                                    ? `${averageTemp} °C`
                                                    : 'Fără date'}
                                        </strong>
                                    </div>
                                </div>

                                {/* 3. Umiditatea internă */}
                                <div className="bg-sky-50/70 border border-sky-100 rounded-xl p-4 flex items-center gap-3">
                                    <div className="p-2.5 bg-sky-100 text-sky-600 rounded-lg">
                                        <Droplets className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <span className="text-xs text-gray-500 block">Umiditate internă</span>
                                        <strong className="text-xl font-black text-gray-800">{latestSensor.humidity} %</strong>
                                    </div>
                                </div>

                                {/* 4. Ultima citire */}
                                <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-4 flex items-center gap-3">
                                    <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-lg">
                                        <Activity className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <span className="text-xs text-gray-500 block">Ultima citire</span>
                                        <strong className="text-sm font-bold text-gray-800">{formatDate(latestSensor.timestamp)}</strong>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="text-sm text-gray-500">
                                Nicio citire de temperatură/umiditate înregistrată încă pentru acest stup.
                            </p>
                        )}
                    </div>
                )}

                <h2 className="text-2xl font-bold text-gray-800 mb-6">
                    Fișă {hiveInfo?.name || `Stup #${id}`} - {isPiConnected ? 'Istoric Intervenții și Telemetrie' : 'Istoric Intervenții'}
                </h2>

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
                            } else if (item.activityType === 'SENSOR') {
                                colorClass = 'bg-indigo-500';
                                bgLightClass = 'bg-indigo-50 text-indigo-600';
                                Icon = Thermometer;
                                title = 'Citire Senzori IoT (Raspberry Pi)';
                            }

                            return (
                                <div key={`${item.activityType}-${item.id || index}`} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex gap-4 relative overflow-hidden hover:shadow-md transition">
                                    <div className={`absolute left-0 top-0 bottom-0 w-2 ${colorClass}`}></div>
                                    <div className={`p-3 rounded-full h-fit ${bgLightClass}`}><Icon className="w-6 h-6" /></div>

                                    <div className="flex-1">
                                        <div className="flex flex-col md:flex-row md:justify-between md:items-start mb-2 gap-2">
                                            <h3 className="font-bold text-lg text-gray-800">{title}</h3>
                                            <div className="flex items-center gap-1 text-sm font-medium text-gray-500 bg-gray-100 px-3 py-1 rounded-full whitespace-nowrap">
                                                <Calendar className="w-4 h-4" /> {formatDate(item.sortDate)}
                                            </div>
                                        </div>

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

                                        {item.activityType === 'SENSOR' && (
                                            <div className="grid grid-cols-3 gap-4 mt-4">
                                                <div><span className="text-xs text-gray-500 block">Temperatură</span><span className="font-bold text-orange-600">{item.temperature} °C</span></div>
                                                <div><span className="text-xs text-gray-500 block">Umiditate</span><span className="font-bold text-sky-600">{item.humidity} %</span></div>
                                                <div><span className="text-xs text-gray-500 block">Status matcă</span><span className="font-bold text-gray-800">{item.queenStatus || 'NORMAL'}</span></div>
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