import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, Loader2 } from 'lucide-react';
import api from '../services/api';

export default function Login() {
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (event) => {
        event.preventDefault();
        setError('');
        setLoading(true);

        try {
            await api.post('/auth/login', {
                email: email.trim(),
                password
            });

            navigate('/dashboard');
        } catch (err) {
            console.error('Eroare login:', err);

            if (err.response?.status === 401 || err.response?.status === 403) {
                setError(
                    'Date de autentificare incorecte sau emailul nu a fost verificat.'
                );
            } else {
                setError(
                    err.response?.data?.message ||
                    'Nu m-am putut conecta la server.'
                );
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-amber-50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
                <div className="mb-6 flex flex-col items-center">
                    <div className="mb-2 rounded-full bg-amber-500 p-3 text-white">
                        <Activity />
                    </div>
                    <h1 className="text-2xl font-bold">BeeHealth AI</h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Conectează-te la contul tău
                    </p>
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                        <label
                            htmlFor="email"
                            className="mb-1 block text-sm font-medium text-gray-700"
                        >
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            className="w-full rounded-lg border p-3"
                            required
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="password"
                            className="mb-1 block text-sm font-medium text-gray-700"
                        >
                            Parolă
                        </label>
                        <input
                            id="password"
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            className="w-full rounded-lg border p-3"
                            required
                        />
                    </div>

                    {error && (
                        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 py-3 font-bold text-white hover:bg-amber-600 disabled:opacity-60"
                    >
                        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                        {loading ? 'Se conectează…' : 'Autentificare'}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-gray-600">
                    Nu ai cont?{' '}
                    <Link
                        to="/register"
                        className="font-semibold text-amber-700 hover:underline"
                    >
                        Creează unul
                    </Link>
                </p>
            </div>
        </div>
    );
}