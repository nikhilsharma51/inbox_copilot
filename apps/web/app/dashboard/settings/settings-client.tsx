
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    AlertCircle,
    CheckCircle2,
    LogOut,
    Mail,
    RefreshCw,
    ShieldAlert,
    Trash2,
    Unplug,
    UserRound,
} from 'lucide-react';

import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth_context';
import type { User } from '@/lib/types';
import { Spinner } from '@/components/ui';
import { DisconnectModal } from '@/components/settings/DisconnectModal';
import { DeleteAccountModal } from '@/components/settings/DeleteAccountModal';

export default function SettingsClient() {
    const router = useRouter();
    const { logout } = useAuth();

    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [showDisconnectModal, setShowDisconnectModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const fetchUser = async () => {
        setIsLoading(true);
        setError(null);

        try {
            const userData = await api.auth.me();
            setUser(userData);
        } catch {
            setError('Unable to load your account information.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        let isMounted = true;

        const loadUser = async () => {
            try {
                const userData = await api.auth.me();

                if (isMounted) {
                    setUser(userData);
                    setError(null);
                }
            } catch {
                if (isMounted) {
                    setError('Unable to load your account information.');
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadUser();

        return () => {
            isMounted = false;
        };
    }, []);

    const handleLogout = async () => {
        if (isLoggingOut) return;

        setIsLoggingOut(true);
        setError(null);

        try {
            await api.auth.logout();
            logout();
            router.replace('/login');
        } catch {
            setError('Logout failed. Please try again.');
            setIsLoggingOut(false);
        }
    };

    const handleDisconnect = async () => {
        await api.auth.disconnect();
        logout();
        router.replace('/login');
    };

    const handleDelete = async () => {
        await api.auth.deleteAccount();
        logout();
        router.replace('/');
    };

    if (isLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-paper">
                <Spinner size="lg" />
            </div>
        );
    }

    if (!user) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-paper px-6">
                <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-8 text-center shadow-sm">
                    <AlertCircle className="mx-auto mb-4 text-[#858B80]" size={32} />

                    <h2 className="text-lg font-semibold text-[#263B32]">
                        Unable to load settings
                    </h2>

                    <p className="mt-2 text-sm text-[#263B32]-soft">
                        {error || 'Something went wrong while loading your account.'}
                    </p>

                    <button
                        onClick={fetchUser}
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-forest-hover"
                    >
                        <RefreshCw size={15} />
                        Try again
                    </button>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-paper">
            <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8">

                <div className="mb-10">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-[#858B80]">
                        Preferences
                    </p>

                    <h1 className="text-3xl font-semibold tracking-tight text-[#263B32]">
                        Settings
                    </h1>

                    <p className="mt-2 text-sm text-[#263B32]-soft">
                        Manage your account and connected services.
                    </p>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
                    >
                        <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />

                        <p className="text-sm text-red-700">{error}</p>
                    </div>
                )}

                <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">

                    <div className="border-b border-line px-6 py-5 sm:px-8">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white-muted">
                                <UserRound size={19} className="text-[#354F42]" />
                            </div>

                            <div>
                                <h2 className="font-semibold text-[#263B32]">
                                    Account information
                                </h2>
                                <p className="text-xs text-[#858B80]">
                                    Your personal account details
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="divide-y divide-line px-6 sm:px-8">

                        <div className="flex items-center justify-between gap-4 py-5">
                            <div>
                                <p className="text-xs font-medium text-[#263B32]-soft">Full name</p>
                                <p className="mt-1 text-sm font-medium text-[#263B32]">
                                    {user.name || 'Not provided'}
                                </p>
                            </div>
                            <UserRound size={18} className="text-[#858B80]" />
                        </div>

                        <div className="flex items-center justify-between gap-4 py-5">
                            <div className="min-w-0">
                                <p className="text-xs font-medium text-[#263B32]-soft">
                                    Email address
                                </p>
                                <p className="mt-1 truncate text-sm font-medium text-[#263B32]">
                                    {user.email}
                                </p>
                            </div>
                            <Mail size={18} className="shrink-0 text-[#858B80]" />
                        </div>

                        <div className="flex items-center justify-between gap-4 py-5">
                            <div className="min-w-0">
                                <p className="text-xs font-medium text-[#263B32]-soft">
                                    Connected Gmail account
                                </p>
                                <p className="mt-1 truncate text-sm font-medium text-[#263B32]">
                                    {user.email}
                                </p>
                            </div>

                            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sage px-3 py-1.5 text-xs font-medium text-[#354F42]">
                                <CheckCircle2 size={13} />
                                Connected
                            </span>
                        </div>
                    </div>

                    <div className="border-t border-line bg-white-muted/40 px-6 py-6 sm:px-8">
                        <div className="mb-4">
                            <h3 className="text-sm font-semibold text-[#263B32]">
                                Account actions
                            </h3>
                            <p className="mt-1 text-xs text-[#858B80]">
                                Manage your connected services or account.
                            </p>
                        </div>

                        <div className="space-y-3">

                            <button
                                type="button"
                                onClick={() => setShowDisconnectModal(true)}
                                className="group flex w-full items-center justify-between rounded-xl border border-line bg-white px-4 py-3.5 text-left transition-all hover:border-terracotta/40 hover:bg-orange-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-terracotta">
                                        <Unplug size={17} />
                                    </div>

                                    <div>
                                        <p className="text-sm font-medium text-[#263B32]">
                                            Disconnect Gmail
                                        </p>
                                        <p className="mt-0.5 text-xs text-[#858B80]">
                                            Remove your connected Gmail account
                                        </p>
                                    </div>
                                </div>

                                <span className="text-[#858B80] transition-transform group-hover:translate-x-1">
                                    →
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setShowDeleteModal(true)}
                                className="group flex w-full items-center justify-between rounded-xl border border-line bg-white px-4 py-3.5 text-left transition-all hover:border-red-200 hover:bg-red-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-600">
                                        <Trash2 size={17} />
                                    </div>

                                    <div>
                                        <p className="text-sm font-medium text-red-700">
                                            Delete account
                                        </p>
                                        <p className="mt-0.5 text-xs text-[#858B80]">
                                            Permanently delete your account and data
                                        </p>
                                    </div>
                                </div>

                                <span className="text-[#858B80] transition-transform group-hover:translate-x-1">
                                    →
                                </span>
                            </button>
                        </div>
                    </div>
                </section>

                <section className="mt-6 rounded-2xl border border-line bg-white p-6 shadow-sm sm:px-8">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white-muted">
                                <ShieldAlert size={19} className="text-[#354F42]" />
                            </div>

                            <div>
                                <h3 className="text-sm font-semibold text-[#263B32]">
                                    Session
                                </h3>
                                <p className="text-xs font-medium text-[#263B32]-soft">
                                    Sign out of your current session.
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            disabled={isLoggingOut}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-forest-hover disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isLoggingOut ? (
                                <Spinner size="sm" />
                            ) : (
                                <LogOut size={16} />
                            )}
                            {isLoggingOut ? 'Signing out...' : 'Logout'}
                        </button>
                    </div>
                </section>

                <p className="mt-8 text-center text-xs text-[#858B80]">
                    Manage your account securely.
                </p>
            </div>

            {showDisconnectModal && (
                <DisconnectModal
                    onConfirm={handleDisconnect}
                    onClose={() => setShowDisconnectModal(false)}
                />
            )}

            {showDeleteModal && (
                <DeleteAccountModal
                    onConfirm={handleDelete}
                    onClose={() => setShowDeleteModal(false)}
                />
            )}
        </main>
    );
}
