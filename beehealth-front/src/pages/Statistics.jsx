import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    PieChart as PieChartIcon,
    Activity,
    AlertTriangle,
    HelpCircle,
    Thermometer,
    Droplets,
    Cpu
} from 'lucide-react';
import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid
} from 'recharts';
import api from '../services/api';

function parseTimestamp(ts) {
    if (!ts) return null;
    if (Array.isArray(ts)) {
        const [year, month, day, hour = 0, minute = 0, second = 0] = ts;
        return new Date(year, month - 1, day, hour, minute, second);
    }
    const parsed = new Date(ts);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export default function Statistics() {
    const navigate = useNavigate();
    const [stats, setStats] = useState({ totalApiaries: 0, totalHives: 0, orphanHives: 0, incertHives: 0 });
    const [loading, setLoading] = useState(true);

    const [apiaries, setApiaries] = useState([]);
    const [hivesByApiary, setHivesByApiary] = useState({});
    const [selectedApiaryId, setSelectedApiaryId] = useState('');
    const [selectedHiveId, setSelectedHiveId] = useState('');
    const [sensorReadings, setSensorReadings] = useState([]);
    const [loadingSensors, setLoadingSensors] = useState(false);
    const [timeRange, setTimeRange] = useState('ALL');

    useEffect(() => {
        async function loadInitialData() {
            try {
                const [statsRes, apiariesRes] = await Promise.all([
                    api.get('/dashboard/stats'),
                    api.get('/apiaries')
                ]);

                setStats(statsRes.data);
                const apiariesList = Array.isArray(apiariesRes.data) ? apiariesRes.data : [];
                setApiaries(apiariesList);

                const hiveEntries = await Promise.all(
                    apiariesList.map(async (ap) => {
                        try {
                            const res = await api.get(`/hives/apiary/${ap.id}`);
                            return [String(ap.id), Array.isArray(res.data) ? res.data : []];
                        } catch {
                            return [String(ap.id), []];
                        }
                    })
                );

                const groupedHives = Object.fromEntries(hiveEntries);
                setHivesByApiary(groupedHives);

                let defaultApiaryId = apiariesList[0] ? String(apiariesList[0].id) : '';
                let defaultHiveId = '';

                for (const ap of apiariesList) {
                    const list = groupedHives[String(ap.id)] || [];
                    const connectedHive = list.find(h => h.raspberryConnected);
                    if (connectedHive) {
                        defaultApiaryId = String(ap.id);
                        defaultHiveId = String(connectedHive.id);
                        break;
                    }
                    if (!defaultHiveId && list.length > 0) {
                        defaultApiaryId = String(ap.id);
                        defaultHiveId = String(list[0].id);
                    }
                }

                setSelectedApiaryId(defaultApiaryId);
                setSelectedHiveId(defaultHiveId);
            } catch (err) {
                console.error("Eroare fetch stats:", err);
            } finally {
                setLoading(false);
            }
        }

        loadInitialData();
    }, []);

    useEffect(() => {
        if (!selectedHiveId) {
            setSensorReadings([]);
            return;
        }

        setLoadingSensors(true);
        api.get(`/sensors/hive/${selectedHiveId}`)
            .then(res => {
                setSensorReadings(Array.isArray(res.data) ? res.data : []);
            })
            .catch(err => {
                console.error("Eroare fetch date senzori:", err);
                setSensorReadings([]);
            })
            .finally(() => {
                setLoadingSensors(false);
            });
    }, [selectedHiveId]);

    const filteredHives = useMemo(() => {
        if (!selectedApiaryId) return [];
        return hivesByApiary[String(selectedApiaryId)] || [];
    }, [hivesByApiary, selectedApiaryId]);

    const handleApiaryChange = (newApiaryId) => {
        setSelectedApiaryId(newApiaryId);
        const matchingHives = hivesByApiary[String(newApiaryId)] || [];
        const nextHive = matchingHives.find(h => h.raspberryConnected) || matchingHives[0];
        setSelectedHiveId(nextHive ? String(nextHive.id) : '');
    };

    const chartData = useMemo(() => {
        const now = Date.now();
        const cutoffMs =
            timeRange === '24H' ? now - 24 * 60 * 60 * 1000 :
                timeRange === '7D' ? now - 7 * 24 * 60 * 60 * 1000 :
                    null;

        return sensorReadings
            .map(item => {
                const dateObj = parseTimestamp(item.timestamp);
                if (!dateObj) return null;
                return {
                    dateObj,
                    timeMs: dateObj.getTime(),
                    shortLabel: dateObj.toLocaleString('ro-RO', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                    }),
                    fullLabel: dateObj.toLocaleString('ro-RO', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    }),
                    temperature: item.temperature !== null && item.temperature !== undefined ? Number(item.temperature) : null,
                    humidity: item.humidity !== null && item.humidity !== undefined ? Number(item.humidity) : null
                };
            })
            .filter(Boolean)
            .filter(point => (cutoffMs ? point.timeMs >= cutoffMs : true))
            .sort((a, b) => a.timeMs - b.timeMs);
    }, [sensorReadings, timeRange]);

    const latestPoint = chartData.length > 0 ? chartData[chartData.length - 1] : null;
    const selectedHiveObj = filteredHives.find(h => String(h.id) === String(selectedHiveId));

    const healthyHives = stats.totalHives - stats.orphanHives - stats.incertHives;

    const data = [
        { name: 'Sănătoși (NORMAL)', value: healthyHives > 0 ? healthyHives : 0, color: '#10b981' },
        { name: 'Orfani (ORFAN)', value: stats.orphanHives || 0, color: '#ef4444' },
        { name: 'Incerți (VERIFICARE)', value: stats.incertHives || 0, color: '#f59e0b' }
    ];

    return (
        <div className="bee-workspace min-h-screen bg-gray-50 p-6">
            <div className="max-w-5xl mx-auto">
                <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-gray-500 hover:text-amber-600 font-medium transition mb-8">
                    <ArrowLeft className="w-5 h-5" /> Înapoi la Dashboard
                </button>

                <div className="flex items-center gap-3 mb-8">
                    <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
                        <PieChartIcon className="w-8 h-8" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800">Rapoarte și Analitice</h2>
                        <p className="text-gray-500 text-sm">Distribuția stării de sănătate a coloniilor și evoluția microclimatului</p>
                    </div>
                </div>

                {loading ? (
                    <div className="text-center py-20 text-gray-500">Se încarcă graficele...</div>
                ) : (
                    <div className="space-y-8">
                        <div className="grid md:grid-cols-2 gap-6">
                            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center min-h-[400px]">
                                <h3 className="text-lg font-bold text-gray-700 w-full mb-4">Pondere Stare Mătci</h3>
                                <ResponsiveContainer width="100%" height={300}>
                                    <PieChart>
                                        <Pie data={data} cx="50%" cy="50%" innerRadius={80} outerRadius={110} paddingAngle={5} dataKey="value">
                                            {data.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                        <Legend verticalAlign="bottom" height={36} iconType="circle" />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>

                            <div className="space-y-4">
                                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-bold text-gray-500 uppercase tracking-wide">Total Stupi Activi</p>
                                        <p className="text-4xl font-black text-gray-800 mt-1">{stats.totalHives}</p>
                                    </div>
                                    <Activity className="w-12 h-12 text-blue-100" />
                                </div>

                                <div className="bg-red-50 p-6 rounded-2xl shadow-sm border border-red-100 flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-bold text-red-700 uppercase tracking-wide">Alerte Critice (Orfani)</p>
                                        <p className="text-4xl font-black text-red-600 mt-1">{stats.orphanHives}</p>
                                    </div>
                                    <AlertTriangle className="w-12 h-12 text-red-200" />
                                </div>

                                <div className="bg-amber-50 p-6 rounded-2xl shadow-sm border border-amber-100 flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-bold text-amber-700 uppercase tracking-wide">Incerți (Nec. Inspecție)</p>
                                        <p className="text-4xl font-black text-amber-600 mt-1">{stats.incertHives}</p>
                                    </div>
                                    <HelpCircle className="w-12 h-12 text-amber-200" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                                <div className="flex items-center gap-3">
                                    <div className="p-2.5 bg-amber-100 text-amber-600 rounded-xl">
                                        <Thermometer className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-gray-800">Evoluție Temperatură și Umiditate (Nod IoT)</h3>
                                        <p className="text-sm text-gray-500">Selectează stupina și stupul pentru a analiza istoricul citirilor DHT11</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-xl self-start">
                                    {[
                                        { id: 'ALL', label: 'Tot istoricul' },
                                        { id: '7D', label: '7 zile' },
                                        { id: '24H', label: '24 ore' }
                                    ].map(option => (
                                        <button
                                            key={option.id}
                                            type="button"
                                            onClick={() => setTimeRange(option.id)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                                timeRange === option.id
                                                    ? 'bg-white text-gray-900 shadow-sm'
                                                    : 'text-gray-600 hover:text-gray-900'
                                            }`}
                                        >
                                            {option.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-4 mb-6">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">
                                        Stupină
                                    </label>
                                    <select
                                        value={selectedApiaryId}
                                        onChange={(e) => handleApiaryChange(e.target.value)}
                                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm font-medium text-gray-800 focus:border-amber-500 focus:bg-white focus:outline-none"
                                    >
                                        {apiaries.length === 0 && <option value="">Nicio stupină disponibilă</option>}
                                        {apiaries.map(apiary => (
                                            <option key={apiary.id} value={apiary.id}>
                                                {apiary.name} {apiary.location ? `(${apiary.location})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">
                                        Stup
                                    </label>
                                    <select
                                        value={selectedHiveId}
                                        onChange={(e) => setSelectedHiveId(e.target.value)}
                                        disabled={filteredHives.length === 0}
                                        className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm font-medium text-gray-800 focus:border-amber-500 focus:bg-white focus:outline-none disabled:opacity-60"
                                    >
                                        {filteredHives.length === 0 && <option value="">Niciun stup în această stupină</option>}
                                        {filteredHives.map(hive => (
                                            <option key={hive.id} value={hive.id}>
                                                {hive.identifier} {hive.raspberryConnected ? '— Nod Raspberry Pi activ' : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {latestPoint && (
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                                    <div className="flex items-center gap-3 p-3.5 rounded-xl bg-orange-50 border border-orange-100">
                                        <Thermometer className="w-5 h-5 text-orange-600 shrink-0" />
                                        <div>
                                            <p className="text-xs font-semibold text-orange-700">Ultima temperatură</p>
                                            <p className="text-lg font-extrabold text-gray-900">
                                                {latestPoint.temperature !== null ? `${latestPoint.temperature} °C` : 'N/A'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 p-3.5 rounded-xl bg-sky-50 border border-sky-100">
                                        <Droplets className="w-5 h-5 text-sky-600 shrink-0" />
                                        <div>
                                            <p className="text-xs font-semibold text-sky-700">Ultima umiditate</p>
                                            <p className="text-lg font-extrabold text-gray-900">
                                                {latestPoint.humidity !== null ? `${latestPoint.humidity} %` : 'N/A'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 p-3.5 rounded-xl bg-gray-50 border border-gray-200">
                                        <Cpu className="w-5 h-5 text-gray-600 shrink-0" />
                                        <div>
                                            <p className="text-xs font-semibold text-gray-600">Citiri în interval</p>
                                            <p className="text-lg font-extrabold text-gray-900">
                                                {chartData.length} {selectedHiveObj?.identifier ? `(${selectedHiveObj.identifier})` : ''}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {loadingSensors ? (
                                <div className="text-center py-16 text-gray-500 text-sm">Se încarcă istoricul senzorilor...</div>
                            ) : chartData.length === 0 ? (
                                <div className="text-center py-14 px-4 rounded-xl bg-gray-50 border border-dashed border-gray-200">
                                    <p className="text-sm font-semibold text-gray-700">
                                        Nu există citiri de temperatură/umiditate pentru stupul și intervalul selectat.
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                        Selectează „Tot istoricul” sau alege un stup care are date înregistrate de senzorul DHT11.
                                    </p>
                                </div>
                            ) : (
                                <div className="w-full h-[340px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                            <XAxis
                                                dataKey="shortLabel"
                                                tick={{ fontSize: 11, fill: '#64748b' }}
                                                tickMargin={8}
                                                minTickGap={24}
                                            />
                                            <YAxis
                                                yAxisId="temp"
                                                unit="°C"
                                                tick={{ fontSize: 12, fill: '#ea580c' }}
                                                domain={['auto', 'auto']}
                                            />
                                            <YAxis
                                                yAxisId="hum"
                                                orientation="right"
                                                unit="%"
                                                tick={{ fontSize: 12, fill: '#0284c7' }}
                                                domain={[0, 100]}
                                            />
                                            <Tooltip
                                                labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel || ''}
                                                formatter={(value, name) => [
                                                    name === 'Temperatură (°C)' ? `${value} °C` : `${value} %`,
                                                    name
                                                ]}
                                                contentStyle={{
                                                    borderRadius: '12px',
                                                    border: '1px solid #e2e8f0',
                                                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                                                }}
                                            />
                                            <Legend verticalAlign="top" height={36} iconType="circle" />
                                            <Line
                                                yAxisId="temp"
                                                type="monotone"
                                                dataKey="temperature"
                                                name="Temperatură (°C)"
                                                stroke="#f97316"
                                                strokeWidth={2.5}
                                                dot={{ r: 3.5, fill: '#f97316' }}
                                                activeDot={{ r: 6 }}
                                                connectNulls
                                            />
                                            <Line
                                                yAxisId="hum"
                                                type="monotone"
                                                dataKey="humidity"
                                                name="Umiditate (%)"
                                                stroke="#0284c7"
                                                strokeWidth={2.5}
                                                dot={{ r: 3.5, fill: '#0284c7' }}
                                                activeDot={{ r: 6 }}
                                                connectNulls
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}