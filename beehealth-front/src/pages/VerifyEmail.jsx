import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import api from '../services/api';

export default function VerifyEmail() {
    const [searchParams] = useSearchParams();
    const [status, setStatus] = useState('loading');
    const [message, setMessage] = useState('Se verifică linkul…');
    const hasRequested = useRef(false);

    useEffect(() => {
        if (hasRequested.current) return;

        const token = searchParams.get('token');

        if (!token) {
            setStatus('error');
            setMessage('Linkul nu conține tokenul de verificare.');
            return;
        }

        hasRequested.current = true;

        api.get('/auth/verify', { params: { token } })
            .then((response) => {
                setStatus('success');
                setMessage(response.data.message || 'Email verificat.');
            })
            .catch((err) => {
                console.error('Eroare verificare email:', err);
                setStatus('error');
                setMessage(
                    err.response?.data?.message ||
                    'Linkul este invalid sau a expirat.'
                );
            });
    }, [searchParams]);

    return (
        <div className="flex min-h-screen items-center justify-center bg-amber-50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl">
                {status === 'loading' && (
                    <Loader2 className="mx-auto h-12 w-12 animate-spin text-amber-500" />
                )}

                {status === 'success' && (
                    <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
                )}

                {status === 'error' && (
                    <XCircle className="mx-auto h-12 w-12 text-red-600" />
                )}

                <h1 className="mt-4 text-2xl font-bold">
                    {status === 'success'
                        ? 'Email verificat'
                        : status === 'error'
                            ? 'Verificarea nu a reușit'
                            : 'Verificare email'}
                </h1>

                <p className="mt-2 text-gray-600">{message}</p>

                {status !== 'loading' && (
                    <Link
                        to="/login"
                        className="mt-6 inline-block rounded-lg bg-amber-500 px-5 py-3 font-bold text-white hover:bg-amber-600"
                    >
                        Mergi la autentificare
                    </Link>
                )}
            </div>
        </div>
    );
}