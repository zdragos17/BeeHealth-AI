import React, { useState } from 'react';
import { Upload, FileAudio, AlertTriangle, CheckCircle2, ArrowLeft, Loader2, HelpCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function AiAnalysis() {
    const navigate = useNavigate();
    const [file, setFile] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [result, setResult] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setResult(null);
            setErrorMessage('');
        }
    };

    const handleAnalysis = async () => {
        if (!file) return;
        setIsAnalyzing(true);
        setErrorMessage('');

        const formData = new FormData();
        formData.append("file", file);

        try {
            const response = await api.post('/hives/analyze-quick', formData);
            const data = response.data;

            // data.confidence din Python reprezintă probabilitatea (0.0 -> 1.0) pentru clasa QUEENLESS
            const probOrfan = (data.confidence ?? 0) * 100;

            // Logica "Smart" pentru a compensa modelul: adăugăm zona de INCERTITUDINE
            let statusText = 'INCERT';
            if (probOrfan > 65) statusText = 'ORFAN';
            else if (probOrfan < 35) statusText = 'NORMAL';

            setResult({
                status: statusText,
                confidence: probOrfan.toFixed(1),
            });

        } catch (error) {
            console.error("Eroare upload:", error);
            setErrorMessage("A apărut o eroare la procesarea fișierului pe server. Verifică dacă serviciul AI rulează.");
        } finally {
            setIsAnalyzing(false);
        }
    };

    // Funcție ajutătoare pentru a schimba culorile și iconițele dinamic
    const getStatusUI = (status) => {
        switch(status) {
            case 'NORMAL':
                return { bg: 'bg-green-50 border-green-200', text: 'text-green-700', icon: <CheckCircle2 className="w-16 h-16 text-green-500" />, desc: "Zumzet normal. Colonia pare sănătoasă și are regină." };
            case 'ORFAN':
                return { bg: 'bg-red-50 border-red-200', text: 'text-red-700', icon: <AlertTriangle className="w-16 h-16 text-red-500" />, desc: "Atenție! Spectrograma indică lipsa mătcii." };
            default:
                return { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-700', icon: <HelpCircle className="w-16 h-16 text-amber-500" />, desc: "Scor neconcludent (zonă gri). Necesită inspecție manuală." };
        }
    };

    return (
        <div className="bee-workspace min-h-screen bg-gray-50 p-6">
            <div className="max-w-3xl mx-auto">
                <button
                    onClick={() => navigate('/dashboard')}
                    className="flex items-center gap-2 text-gray-500 hover:text-amber-600 mb-6 transition font-medium"
                >
                    <ArrowLeft className="w-5 h-5" /> Înapoi la Panoul de Control
                </button>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">Analiză AI Zgomot Stup</h2>
                    <p className="text-gray-500 text-sm mb-8">
                        Încarcă o înregistrare audio (.wav sau .mp3) cu zumzetul albinelor. Rețeaua neuronală (CNN) va analiza spectrograma pentru a identifica lipsa mătcii.
                    </p>

                    {errorMessage && (
                        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-center gap-3">
                            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
                            <span>{errorMessage}</span>
                        </div>
                    )}

                    {/* Zona de Upload */}
                    <div className="border-2 border-dashed border-gray-300 rounded-xl p-10 flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition relative">
                        <input
                            type="file"
                            accept=".wav,.mp3"
                            onChange={handleFileChange}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        {!file ? (
                            <>
                                <Upload className="w-12 h-12 text-gray-400 mb-4" />
                                <span className="text-gray-600 font-medium">Click sau trage fișierul audio aici</span>
                                <span className="text-xs text-gray-400 mt-2">Suportă fișiere .WAV, .MP3 (Max 10MB)</span>
                            </>
                        ) : (
                            <>
                                <FileAudio className="w-12 h-12 text-amber-500 mb-4" />
                                <span className="text-gray-800 font-bold">{file.name}</span>
                                <span className="text-xs text-gray-500 mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                            </>
                        )}
                    </div>

                    <button
                        onClick={handleAnalysis}
                        disabled={!file || isAnalyzing}
                        className={`mt-6 w-full py-3 rounded-lg font-bold text-white flex justify-center items-center gap-2 transition ${
                            !file ? 'bg-gray-300 cursor-not-allowed' : 'bg-amber-500 hover:bg-amber-600 shadow-md'
                        }`}
                    >
                        {isAnalyzing ? (
                            <><Loader2 className="w-5 h-5 animate-spin" /> Se analizează spectrograma...</>
                        ) : (
                            'Analizează Sunetul'
                        )}
                    </button>

                    {/* Afișare Rezultat AI */}
                    {result && (
                        <div className={`mt-8 p-6 rounded-xl border flex items-center justify-between ${getStatusUI(result.status).bg}`}>
                            <div>
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Diagnostic AI</span>
                                <div className={`text-2xl font-black mt-1 ${getStatusUI(result.status).text}`}>
                                    {result.status === 'INCERT' ? 'DIAGNOSTIC INCERT' : `STUP ${result.status}`}
                                </div>
                                <div className="text-sm text-gray-700 mt-1 mb-2 font-medium">
                                    {getStatusUI(result.status).desc}
                                </div>
                                <div className="text-sm text-gray-600">
                                    Probabilitate de stup orfan: <span className="font-bold">{result.confidence}%</span>
                                </div>
                            </div>
                            <div>
                                {getStatusUI(result.status).icon}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}