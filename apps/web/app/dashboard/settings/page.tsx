'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth_context';
import { User } from '@/lib/types';
import { Spinner } from '@/components/ui';
import { DisconnectModal } from '@/components/settings/DisconnectModal';
import { DeleteAccountModal } from '@/components/settings/DeleteAccountModal';
import { RotateCw } from 'lucide-react';

export default function SettingsPage() {
  const router = useRouter();
  const { logout } = useAuth();

  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDisconnectModal, setShowDisconnectModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const userData = await api.auth.me();
        setUser(userData);
        setError(null);
      } catch (err) {
        setError('Failed to load user information');
      } finally {
        setIsLoading(false);
      }
    };

    fetchUser();
  }, []);

  const handleLogout = async () => {
    try {
      await api.auth.logout();
      logout();
      router.push('/login');
    } catch (err) {
      setError('Logout failed. Please try again.');
    }
  };

  const handleDisconnect = async () => {
    try {
      await api.auth.disconnect();
      logout();
      router.push('/login');
    } catch (err) {
      throw err;
    }
  };

  const handleDelete = async () => {
    try {
      await api.auth.deleteAccount();
      logout();
      router.push('/');
    } catch (err) {
      throw err;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-paper">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-paper">
        <p className="text-muted">Unable to load settings</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper">
      <div className="max-w-2xl mx-auto px-6 py-8">
        <h1 className="text-3xl font-semibold text-ink mb-8">Settings</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        <div className="bg-surface border border-line rounded-lg p-8 mb-8">
          <h2 className="text-xl font-semibold text-ink mb-6">Account</h2>

          <div className="space-y-6">
            <div>
              <p className="text-sm text-muted mb-1">Name</p>
              <p className="text-ink font-medium">{user.name || '—'}</p>
            </div>

            <div>
              <p className="text-sm text-muted mb-1">Email</p>
              <p className="text-ink font-medium">{user.email}</p>
            </div>

            <div>
              <p className="text-sm text-muted mb-1">Gmail Account</p>
              <div className="flex items-center gap-3">
                <p className="text-ink font-medium">{user.email}</p>
                <span className="inline-flex items-center rounded-full bg-sage px-3 py-1">
                  <span className="text-xs font-medium text-forest">Connected</span>
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-line space-y-3">
            <button
              onClick={() => setShowDisconnectModal(true)}
              className="w-full text-left px-4 py-3 rounded-lg border border-line hover:bg-surface-muted transition-colors text-sm font-medium text-terracotta"
            >
              Disconnect Gmail
            </button>

            <button
              onClick={() => setShowDeleteModal(true)}
              className="w-full text-left px-4 py-3 rounded-lg border border-line hover:bg-surface-muted transition-colors text-sm font-medium text-red-700"
            >
              Delete Account
            </button>

            <button
              onClick={handleLogout}
              className="w-full text-left px-4 py-3 rounded-lg bg-forest text-paper text-sm font-medium hover:bg-forest-hover transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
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
    </div>
  );
}
