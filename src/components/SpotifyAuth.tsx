'use client';

import { useState, useEffect } from 'react';
import { LogOut, User, Check } from 'lucide-react';
import { getUserProfile, clearTokens, getValidAccessToken } from '@/lib/spotify-user';

interface SpotifyAuthProps {
	onLoginChange?: (isLoggedIn: boolean) => void;
	compact?: boolean;
}

const SpotifyGlyph = () => (
	<svg width="16" height="16" viewBox="0 0 24 24" className="shrink-0" aria-hidden="true" style={{ width: '16px', height: '16px' }}>
		<path
			fill="white"
			d="M12 0C5.4 0 0 5.4 0 12c0 6.6 5.4 12 12 12s12-5.4 12-12C24 5.4 18.6 0 12 0Zm5.5 17.3c-.2.3-.5.4-.8.2-2.3-1.4-5.1-1.8-8.5-1-.3.1-.6-.1-.7-.4-.1-.3.1-.6.4-.7 3.8-.9 6.9-.5 9.4 1.1.3.2.4.5.2.8Zm1.1-3c-.2.3-.6.4-.9.2-2.7-1.7-6.9-2.2-10.1-1.2-.3.1-.7-.1-.8-.4-.1-.3.1-.7.4-.8 3.6-1.1 8.2-.6 11.3 1.4.3.1.4.5.1.8Zm.1-3.1c-3.2-1.9-8.5-2-11.6-1.1-.4.1-.8-.1-.9-.5-.1-.4.1-.8.5-.9 3.5-1 9.3-.9 12.9 1.3.3.2.4.7.2 1-.2.3-.7.4-1.1.2Z"
		/>
	</svg>
);

export default function SpotifyAuth({ onLoginChange, compact = false }: SpotifyAuthProps) {
	const [user, setUser] = useState<any>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		checkAuth();
	}, []);

	const checkAuth = async () => {
		const token = await getValidAccessToken();
		if (token) {
			const profile = await getUserProfile();
			setUser(profile);
			onLoginChange?.(!!profile);
		} else {
			setUser(null);
			onLoginChange?.(false);
		}
		setLoading(false);
	};

	const handleLogin = async () => {
		const response = await fetch('/api/spotify/login');
		const data = await response.json();
		if (data.url) {
			window.location.href = data.url;
		}
	};

	const handleLogout = () => {
		clearTokens();
		setUser(null);
		onLoginChange?.(false);
	};

	if (loading) return null;

	if (user) {
		return (
			<div className="flex items-center gap-2.5 bg-[#1DB954]/10 rounded-full pl-1.5 pr-3 py-1 border border-[#1DB954]/30 backdrop-blur-sm">
				<div className="relative">
					{user.images?.[0]?.url ? (
						<img src={user.images[0].url} alt={user.display_name} className="w-6 h-6 rounded-full" />
					) : (
						<div className="w-6 h-6 rounded-full bg-[#1DB954] flex items-center justify-center">
							<User className="w-3 h-3 text-black" />
						</div>
					)}
					<div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-[#1DB954] rounded-full flex items-center justify-center border border-[#0a0e27]">
						<Check className="w-2 h-2 text-black" strokeWidth={3} />
					</div>
				</div>
				<div className="flex items-center gap-1.5">
					<span className="text-xs font-medium text-white/90">{user.display_name}</span>
					<div className="w-1 h-1 rounded-full bg-[#1DB954]" />
					<span className="text-[10px] text-[#1DB954] font-semibold uppercase tracking-wide">Connected</span>
				</div>
				<button
					onClick={handleLogout}
					className="ml-1 p-1 hover:bg-white/10 rounded-full transition-colors"
					title="Disconnect"
				>
					<LogOut className="w-3 h-3 text-white/60 hover:text-white" />
				</button>
			</div>
		);
	}

	return (
		<button
			onClick={handleLogin}
			className="w-full aurora-btn aurora-btn-success justify-center gap-1.5 !py-2 text-xs font-semibold"
		>
			<SpotifyGlyph />
			<span>Spotify</span>
		</button>
	);
}
