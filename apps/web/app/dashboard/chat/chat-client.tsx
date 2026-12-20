'use client';

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { useChat } from '@/hooks/useChat';
import { ChatAnswer } from '@/components/ChatAnswer';
import { Spinner } from '@/components/ui';
import { MessageCircle, AlertCircle, ArrowUp, Sparkles } from 'lucide-react';

const EXAMPLE_QUESTIONS = [
    'Which emails need a reply?',
    'Summarize my unread emails',
    'What are the high-priority threads?',
];

export default function ChatClientPage() {
    const {
        messages,
        isPending,
        showReconnectBanner,
        sendMessage,
        validateMessage,
    } = useChat();

    const [input, setInput] = useState('');
    const [isComposing, setIsComposing] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        const container = messagesContainerRef.current;
        if (!container || messages.length === 0) return;

        const isNearBottom =
            container.scrollHeight - container.scrollTop - container.clientHeight < 100;

        if (isNearBottom) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages]);

    const currentValidationError = validateMessage(input);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();

        const error = validateMessage(input);
        if (error || isPending) return;

        const userInput = input;
        setInput('');

        const sendError = await sendMessage(userInput);
        if (sendError) setInput(userInput);
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
            e.preventDefault();
            handleSubmit(e as unknown as FormEvent);
        }
    };

    const handleExampleClick = (question: string) => {
        setInput(question);
        textareaRef.current?.focus();
    };

    const charCount = input.length;
    const isOverLimit = charCount > 2000;

    return (
        <div className="flex flex-col h-screen bg-paper text-ink">

            {/* Connection warning */}
            {showReconnectBanner && (
                <div className="flex items-center justify-center gap-2 px-4 py-2.5 bg-terracotta/10 border-b border-terracotta/20">
                    <AlertCircle size={15} className="text-terracotta shrink-0" />
                    <p className="text-xs text-terracotta font-medium">
                        Your Gmail connection needs to be refreshed.
                        <a href="/dashboard" className="ml-1 font-semibold underline underline-offset-2">
                            Go to dashboard
                        </a>
                    </p>
                </div>
            )}

            {/* Minimal header */}
            <header className="h-14 shrink-0 flex items-center justify-between px-5 md:px-8 border-b border-line/70 bg-surface/80">
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-forest/10 flex items-center justify-center">
                        <MessageCircle size={17} className="text-forest" strokeWidth={2} />
                    </div>
                    <span className="text-sm font-semibold tracking-tight text-ink">
                        Inbox Assistant
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-forest" />
                    <span className="text-xs text-muted hidden sm:inline">
                        Your personal inbox assistant
                    </span>
                </div>
            </header>

            {/* Chat area */}
            <main
                ref={messagesContainerRef}
                className="flex-1 min-h-0 overflow-y-auto px-4 md:px-6"
            >
                <div className="max-w-[720px] mx-auto min-h-full flex flex-col">

                    {messages.length === 0 ? (

                        /* Welcome screen */
                        <div className="flex-1 flex flex-col justify-center items-center py-12">

                            <div className="w-12 h-12 rounded-2xl bg-forest/10 flex items-center justify-center mb-6">
                                <Sparkles size={23} className="text-forest" strokeWidth={1.7} />
                            </div>

                            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-ink text-center">
                                Ask your inbox.
                            </h1>

                            <p className="text-sm text-ink-soft mt-2 text-center max-w-sm leading-relaxed">
                                Find important emails, understand conversations, and get help with replies.
                            </p>

                            <div className="w-full max-w-[520px] mt-9">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-3 px-1">
                                    Try asking
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {EXAMPLE_QUESTIONS.map((question, index) => (
                                        <button
                                            key={index}
                                            onClick={() => handleExampleClick(question)}
                                            className={`group text-left flex items-center gap-3 px-4 py-3.5 rounded-xl border border-line bg-surface hover:border-forest/40 hover:bg-sage/10 transition-all duration-200 ${index === 2 ? 'sm:col-span-2' : ''
                                                }`}
                                        >
                                            <MessageCircle
                                                size={15}
                                                className="text-muted group-hover:text-forest shrink-0 transition-colors"
                                            />
                                            <span className="text-[13px] font-medium text-ink-soft group-hover:text-ink transition-colors">
                                                {question}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                    ) : (

                        /* Conversation */
                        <div className="py-8 md:py-10">
                            {messages.map((message) => (
                                <ChatAnswer key={message.id} message={message} />
                            ))}

                            {isPending && (
                                <div className="flex justify-start mb-6 animate-in fade-in-50">
                                    <div className="flex items-center gap-3 px-3 py-2 text-ink-soft">
                                        <Spinner className="w-4 h-4 text-forest" />
                                        <span className="text-sm">Thinking...</span>
                                    </div>
                                </div>
                            )}

                            <div ref={messagesEndRef} />
                        </div>
                    )}
                </div>
            </main>

            {/* Compact composer */}
            <footer className="shrink-0 px-4 pt-3 pb-4 md:px-6 md:pb-5 bg-paper">
                <div className="max-w-[720px] mx-auto">

                    <form onSubmit={handleSubmit}>
                        <div className={`relative rounded-2xl border bg-surface shadow-sm transition-all duration-200 ${currentValidationError
                                ? 'border-terracotta/50'
                                : 'border-line focus-within:border-forest/50 focus-within:shadow-md'
                            }`}>

                            <textarea
                                ref={textareaRef}
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                onCompositionStart={() => setIsComposing(true)}
                                onCompositionEnd={() => setIsComposing(false)}
                                placeholder="Ask anything about your inbox..."
                                disabled={isPending}
                                rows={2}
                                className="w-full resize-none bg-transparent text-sm text-ink placeholder:text-muted px-4 pt-4 pb-11 outline-none disabled:opacity-50"
                                style={{ maxHeight: '160px' }}
                            />

                            <div className="absolute bottom-2.5 left-4 flex items-center gap-2">
                                <span className={`text-[10px] ${isOverLimit ? 'text-terracotta font-semibold' : 'text-muted'
                                    }`}>
                                    {charCount}/2000
                                </span>
                            </div>

                            <button
                                type="submit"
                                disabled={isPending || !!currentValidationError || !input.trim()}
                                aria-label="Send message"
                                className="absolute bottom-2 right-2 w-8 h-8 rounded-lg bg-forest text-paper flex items-center justify-center hover:bg-forest-hover disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95"
                            >
                                {isPending ? (
                                    <Spinner className="w-4 h-4" />
                                ) : (
                                    <ArrowUp size={17} strokeWidth={2.5} />
                                )}
                            </button>
                        </div>

                        {currentValidationError && (
                            <div className="flex items-center gap-2 mt-2 px-2">
                                <AlertCircle size={13} className="text-terracotta shrink-0" />
                                <p className="text-xs text-terracotta font-medium">
                                    {currentValidationError}
                                </p>
                            </div>
                        )}
                    </form>

                    <p className="text-center text-[10px] text-muted mt-2.5">
                        Enter to send · Shift + Enter for a new line
                    </p>
                </div>
            </footer>
        </div>
    );
}