'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/authContext';

export default function HomePage() {
  const router = useRouter();
  const pathname = usePathname();
  const { isLoggedIn } = useAuth();

  useEffect(() => {
    if (pathname.startsWith('/share')) {
      return;
    }

    // For any other route (like the root '/'), perform the standard redirect.
    if (isLoggedIn) {
      router.push('/dashboard');
    } else {
      router.push('/login');
    }
  }, [isLoggedIn, router, pathname]);

  
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <p>Loading FileVault...</p>
    </div>
  );
}

