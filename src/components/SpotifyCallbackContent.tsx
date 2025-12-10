'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { saveTokens } from '@/lib/spotify-user';
import { Loader2 } from 'lucide-react';

declare global {
	interface Window {
		gtag?: (...args: any[]) => void;
	}
}

export default function SpotifyCallbackContent() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const [status, setStatus] = useState('Authenticating...');

	useEffect(() => {
		const code = searchParams.get('code');
		const error = searchParams.get('error');

		if (error) {
			setStatus('Authentication failed');
			setTimeout(() => router.push('/'), 2000);
			return;
		}

		if (code) {
			exchangeCode(code);
		}
	}, [searchParams, router]);

	const exchangeCode = async (code: string) => {
		try {
			const response = await fetch('/api/spotify/exchange', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ code })
			});

			const data = await response.json();

			if (!response.ok) {
				console.error('Exchange failed:', data);
				throw new Error(data.error || 'Failed to exchange code');
			}

			saveTokens(data);

			// Track successful Spotify login
			if (typeof window !== 'undefined' && window.gtag) {
				window.gtag('event', 'spotify_login', { event_category: 'authentication' });
			}

			setStatus('Success! Redirecting...');
			setTimeout(() => router.push('/'), 1000);
		} catch (error) {
			console.error('Exchange error:', error);
			setStatus(`Authentication failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
			setTimeout(() => router.push('/'), 3000);
		}
	};

	return (
		<div className="min-h-screen bg-[#0a0e27] flex items-center justify-center text-white">
			<div className="text-center space-y-4">
				<Loader2 className="w-10 h-10 animate-spin mx-auto text-indigo-500" />
				<h1 className="text-xl font-bold">{status}</h1>
			</div>
		</div>
	);
}
