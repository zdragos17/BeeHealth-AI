
import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, ArrowLeft, Sparkles, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function AiConsultant() {
    const navigate = useNavigate();

    const [messages, setMessages] = useState([
        {
            sender: 'ai',
            text: 'Salut! Sunt asistentul tău apicol digital. Te pot ajuta cu scheme de tratamente, calendarul de cules (salcâm, rapiță) sau sfaturi de întreținere a stupilor. Cu ce te ajut azi?'
        }
    ]);

    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    // Auto-scroll la ultimul mesaj
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const sendMessage = async (e) => {
        e.preventDefault();

        if (!input.trim() || isLoading) return;

        const userMsg = input.trim();

        // Adăugăm mesajul utilizatorului la istoricul conversației
        const updatedMessages = [
            ...messages,
            { sender: 'user', text: userMsg }
        ];

        setMessages(updatedMessages);
        setInput('');
        setIsLoading(true);

        try {
            // Trimitem întregul istoric către backend
            const conversationHistory = updatedMessages.map(msg => ({
                sender: msg.sender,
                text: msg.text
            }));

            const response = await api.post(
                '/ai-consultant/ask',
                conversationHistory
            );

            // Preluăm răspunsul AI
            const aiReply = response.data?.reply;

            if (!aiReply) {
                throw new Error('Răspuns invalid de la server.');
            }

            setMessages(prev => [
                ...prev,
                { sender: 'ai', text: aiReply }
            ]);

        } catch (error) {
            console.error('Eroare AI Consultant:', error);

            setMessages(prev => [
                ...prev,
                {
                    sender: 'ai',
                    text: 'Scuze, a apărut o eroare la rețea. Te rog repetă întrebarea.'
                }
            ]);

        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="bee-workspace min-h-screen bg-gray-50 flex flex-col p-4 md:p-6">
            <div className="max-w-3xl mx-auto w-full flex-1 flex flex-col bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">

                {/* Header Chat */}
                <div className="bg-amber-500 p-4 text-white flex items-center gap-4 shadow-md z-10">
                    <button
                        onClick={() => navigate(-1)}
                        className="hover:bg-amber-600 p-2 rounded-full transition"
                    >
                        <ArrowLeft className="w-6 h-6" />
                    </button>

                    <div className="flex-1">
                        <h2 className="text-xl font-bold flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-amber-200" />
                            Consultant Apicol AI
                        </h2>

                        <p className="text-amber-100 text-sm">
                            Powered by OpenAI
                        </p>
                    </div>
                </div>

                {/* Fereastra de Mesaje */}
                <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-50 space-y-6">

                    {messages.map((msg, index) => (
                        <div
                            key={index}
                            className={`flex gap-3 max-w-[85%] ${
                                msg.sender === 'user'
                                    ? 'ml-auto flex-row-reverse'
                                    : ''
                            }`}
                        >
                            <div
                                className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center shadow-sm ${
                                    msg.sender === 'user'
                                        ? 'bg-blue-600'
                                        : 'bg-amber-500'
                                }`}
                            >
                                {msg.sender === 'user' ? (
                                    <User className="w-5 h-5 text-white" />
                                ) : (
                                    <Bot className="w-6 h-6 text-white" />
                                )}
                            </div>

                            <div
                                className={`p-4 rounded-2xl shadow-sm ${
                                    msg.sender === 'user'
                                        ? 'bg-blue-600 text-white rounded-tr-none'
                                        : 'bg-white text-gray-800 rounded-tl-none border border-gray-100'
                                }`}
                            >
                                <p className="leading-relaxed whitespace-pre-wrap">
                                    {msg.text}
                                </p>
                            </div>
                        </div>
                    ))}

                    {isLoading && (
                        <div className="flex gap-3 max-w-[85%]">
                            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-amber-500 flex items-center justify-center shadow-sm">
                                <Bot className="w-6 h-6 text-white" />
                            </div>

                            <div className="p-4 bg-white rounded-2xl rounded-tl-none border border-gray-100 shadow-sm flex items-center gap-3">
                                <Loader2 className="w-5 h-5 animate-spin text-amber-500" />

                                <span className="text-gray-500 italic text-sm">
                                    AI-ul gândește răspunsul...
                                </span>
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-4 bg-white border-t border-gray-100">
                    <form
                        onSubmit={sendMessage}
                        className="flex gap-2 relative"
                    >
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Întreabă despre tratamente anti-varroa, cules la rapiță..."
                            className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-6 py-4 outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all shadow-inner"
                            disabled={isLoading}
                        />

                        <button
                            type="submit"
                            disabled={isLoading || !input.trim()}
                            className="absolute right-2 top-2 bottom-2 aspect-square bg-amber-500 hover:bg-amber-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-full flex items-center justify-center transition-colors shadow-md"
                        >
                            <Send className="w-5 h-5 -ml-1" />
                        </button>
                    </form>
                </div>

            </div>
        </div>
    );
}
