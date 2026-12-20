import type { ReactNode } from 'react';
import LoginProviders from '@/components/login-providers';

export default function LoginLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <LoginProviders>
      {children}
    </LoginProviders>
  );
}
