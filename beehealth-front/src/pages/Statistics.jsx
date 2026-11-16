import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, PieChart as PieChartIcon, Activity, AlertTriangle, HelpCircle } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import api from '../services/api';

export default function Statistics() {
    const navigate = useNavigate();
    const [stats, setStats] = useState({ totalApiaries: 0, totalHives: 0, orphanHives: 0, incertHives: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/dashboard/stats')
            .then(res => {
                setStats(res.data);
                setLoading(false);
            })
            .catch(err => {
                console.error("Eroare fetch stats:", err);
                setLoading(false);
            });
    }, []);

    // Calculăm stupii perfect sănătoși
    const healthyHives = stats.totalHives - stats.orphanHives - stats.incertHives;

    // Datele formatate pentru librăria Recharts
    const data = [
        { name: 'Sănătoși (NORMAL)', value: healthyHives > 0 ? healthyHives : 0, color: '#10b981' }, // Verde
        { name: 'Orfani (ORFAN)', value: stats.orphanHives || 0, color: '#ef4444' }, // Roșu
        { name: 'Incerți (VERIFICARE)', value: stats.incertHives || 0, color: '#f59e0b' } // Galben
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
                        <p className="text-gray-500 text-sm">Distribuția stării de sănătate a coloniilor la nivel global</p>
                    </div>
                </div>

                {loading ? (
                    <div className="text-center py-20 text-gray-500">Se încarcă graficele...</div>
                ) : (
                    <div className="grid md:grid-cols-2 gap-6">
                        {/* Cardul cu Graficul Vizual */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center min-h-[400px]">
                            <h3 className="text-lg font-bold text-gray-700 w-full mb-4">Pondere Stare Mătci</h3>
                            <ResponsiveContainer w-full="true" height={300}>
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

                        {/* Cardurile cu metrici rapide */}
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
                )}
            </div>
        </div>
    );
}
