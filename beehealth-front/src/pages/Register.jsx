import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Loader2 } from 'lucide-react';
import api from '../services/api';

export default function Register() {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleRegister = async (event) => {
        event.preventDefault();
        setMessage('');
        setError('');
        setLoading(true);

        try {
            const response = await api.post('/auth/register', {
                username: username.trim(),
                email: email.trim(),
                password
            });

            setMessage(
                response.data.message ||
                'Contul a fost creat. Verifică emailul pentru linkul de activare.'
            );
        } catch (err) {
            console.error('Eroare înregistrare:', err);
            setError(
                err.response?.data?.message ||
                'Nu am putut crea contul. Verifică datele și încearcă din nou.'
            );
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
                    <h1 className="text-2xl font-bold">Creează cont</h1>
                    <p className="mt-1 text-center text-sm text-gray-500">
                        Contul va fi creat imediat și te vei putea autentifica.
                    </p>
                </div>

                <form onSubmit={handleRegister} className="space-y-4">
                    <div>
                        <label
                            htmlFor="username"
                            className="mb-1 block text-sm font-medium text-gray-700"
                        >
                            Nume de utilizator
                        </label>
                        <input
                            id="username"
                            autoComplete="username"
                            minLength={3}
                            maxLength={50}
                            value={username}
                            onChange={(event) => setUsername(event.target.value)}
                            className="w-full rounded-lg border p-3"
                            required
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="register-email"
                            className="mb-1 block text-sm font-medium text-gray-700"
                        >
                            Email
                        </label>
                        <input
                            id="register-email"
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
                            htmlFor="register-password"
                            className="mb-1 block text-sm font-medium text-gray-700"
                        >
                            Parolă (minimum 8 caractere)
                        </label>
                        <input
                            id="register-password"
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={72}
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            className="w-full rounded-lg border p-3"
                            required
                        />
                    </div>

                    {message && (
                        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
                            {message}
                        </div>
                    )}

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
                        {loading ? 'Se creează contul…' : 'Înregistrează-mă'}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-gray-600">
                    Ai deja cont?{' '}
                    <Link
                        to="/login"
                        className="font-semibold text-amber-700 hover:underline"
                    >
                        Autentifică-te
                    </Link>
                </p>
            </div>
        </div>
    );
}