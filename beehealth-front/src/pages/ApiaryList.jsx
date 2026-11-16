import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    Plus,
    MapPin,
    Grid,
    Loader2,
    X,
    Pencil,
    Trash2,
} from 'lucide-react';
import api from '../services/api';

const emptyForm = { name: '', location: '' };

export default function ApiaryList() {
    const navigate = useNavigate();

    const [apiaries, setApiaries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingApiary, setEditingApiary] = useState(null);
    const [formData, setFormData] = useState(emptyForm);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        loadApiaries();
    }, []);

    const loadApiaries = async () => {
        try {
            setError('');
            const response = await api.get('/apiaries');
            setApiaries(response.data);
        } catch (err) {
            console.error('Nu am putut încărca stupinele:', err);
            setError('Nu am putut încărca stupinele. Încearcă să reîncarci pagina.');
        } finally {
            setLoading(false);
        }
    };

    const openCreateForm = () => {
        setEditingApiary(null);
        setFormData(emptyForm);
        setError('');
        setIsFormOpen(true);
    };

    const openEditForm = (event, apiary) => {
        event.stopPropagation();
        setEditingApiary(apiary);
        setFormData({
            name: apiary.name ?? '',
            location: apiary.location ?? '',
        });
        setError('');
        setIsFormOpen(true);
    };

    const closeForm = () => {
        setIsFormOpen(false);
        setEditingApiary(null);
        setFormData(emptyForm);
        setError('');
    };

    const handleSave = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError('');

        const payload = {
            name: formData.name.trim(),
            location: formData.location.trim(),
        };

        try {
            if (editingApiary) {
                const response = await api.put(
                    `/apiaries/${editingApiary.id}`,
                    payload
                );

                setApiaries((current) =>
                    current.map((apiary) =>
                        apiary.id === editingApiary.id
                            ? response.data
                            : apiary
                    )
                );
            } else {
                const response = await api.post('/apiaries', payload);
                setApiaries((current) => [...current, response.data]);
            }

            closeForm();
        } catch (err) {
            console.error('Nu am putut salva stupina:', err);
            setError('Nu am putut salva stupina. Verifică datele și încearcă din nou.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;

        setError('');

        try {
            await api.delete(`/apiaries/${deleteTarget.id}`);
            setApiaries((current) =>
                current.filter((apiary) => apiary.id !== deleteTarget.id)
            );
            setDeleteTarget(null);
        } catch (err) {
            console.error('Nu am putut șterge stupina:', err);
            setError(
                'Stupina nu a putut fi ștearsă. Este posibil să aibă stupi asociați.'
            );
            setDeleteTarget(null);
        }
    };

    return (
        <div className="bee-workspace min-h-screen bg-gray-50 p-6 relative">
            <div className="max-w-5xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="flex items-center gap-2 text-gray-500 hover:text-blue-600 font-medium"
                    >
                        <ArrowLeft className="w-5 h-5" />
                        Înapoi
                    </button>

                    <button
                        onClick={openCreateForm}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition"
                    >
                        <Plus className="w-5 h-5" />
                        Adaugă Stupină
                    </button>
                </div>

                <h2 className="text-2xl font-bold text-gray-800 mb-6">
                    Stupinele Mele
                </h2>

                {error && (
                    <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="flex justify-center py-20 text-gray-500">
                        <Loader2 className="w-8 h-8 animate-spin" />
                    </div>
                ) : apiaries.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-gray-500">
                        Nu ai încă nicio stupină. Apasă „Adaugă Stupină” pentru
                        a crea una.
                    </div>
                ) : (
                    <div className="grid md:grid-cols-3 gap-6">
                        {apiaries.map((apiary) => (
                            <div
                                key={apiary.id}
                                onClick={() =>
                                    navigate(`/apiaries/${apiary.id}/hives`)
                                }
                                className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md hover:border-blue-300 transition cursor-pointer group"
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div className="p-3 bg-blue-50 text-blue-600 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition">
                                        <Grid className="w-6 h-6" />
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-bold px-2 py-1 bg-green-100 text-green-700 rounded-full">
                                            Activă
                                        </span>

                                        <button
                                            type="button"
                                            title="Editează stupina"
                                            aria-label={`Editează ${apiary.name}`}
                                            onClick={(event) =>
                                                openEditForm(event, apiary)
                                            }
                                            className="p-2 rounded-lg text-blue-600 hover:bg-blue-50"
                                        >
                                            <Pencil className="w-4 h-4" />
                                        </button>

                                        <button
                                            type="button"
                                            title="Șterge stupina"
                                            aria-label={`Șterge ${apiary.name}`}
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                setError('');
                                                setDeleteTarget(apiary);
                                            }}
                                            className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                <h3 className="text-xl font-bold text-gray-800">
                                    {apiary.name}
                                </h3>

                                <div className="flex items-center gap-1 text-sm text-gray-500 mt-2">
                                    <MapPin className="w-4 h-4" />
                                    {apiary.location}
                                </div>

                                <p className="mt-4 text-sm text-blue-600">
                                    Apasă pentru a vedea stupii
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {isFormOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold">
                                {editingApiary
                                    ? 'Editează Stupina'
                                    : 'Stupină Nouă'}
                            </h3>

                            <button
                                type="button"
                                onClick={closeForm}
                                className="text-gray-400 hover:text-red-500"
                                aria-label="Închide"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Nume Stupină
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(event) =>
                                        setFormData((current) => ({
                                            ...current,
                                            name: event.target.value,
                                        }))
                                    }
                                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="ex: Stupina Pădure"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Locație
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={formData.location}
                                    onChange={(event) =>
                                        setFormData((current) => ({
                                            ...current,
                                            location: event.target.value,
                                        }))
                                    }
                                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="ex: Botiza, Maramureș"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full py-2 mt-4 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 disabled:opacity-60"
                            >
                                {saving
                                    ? 'Se salvează...'
                                    : editingApiary
                                        ? 'Salvează modificările'
                                        : 'Salvează'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {deleteTarget && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
                        <h3 className="text-xl font-bold text-gray-800">
                            Ștergi stupina?
                        </h3>

                        <p className="text-gray-600 mt-3">
                            Confirmi ștergerea stupinei „{deleteTarget.name}”?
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
                                onClick={handleDelete}
                                className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700"
                            >
                                Șterge
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
