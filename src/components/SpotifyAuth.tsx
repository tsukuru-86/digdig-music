'use client';

import { useState, useEffect } from 'react';
import { LogIn, LogOut, User } from 'lucide-react';
import { getUserProfile, clearTokens, getValidAccessToken } from '@/lib/spotify-user';

interface SpotifyAuthProps {
	onLoginChange?: (isLoggedIn: boolean) => void;
}

export default function SpotifyAuth({ onLoginChange }: SpotifyAuthProps) {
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
			<div className="flex items-center gap-3 bg-white/5 rounded-full pl-2 pr-4 py-1.5 border border-white/10">
				{user.images?.[0]?.url ? (
					<img src={user.images[0].url} alt={user.display_name} className="w-6 h-6 rounded-full" />
				) : (
					<div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
						<User className="w-3 h-3 text-black" />
					</div>
				)}
				<span className="text-xs font-medium text-white/80">{user.display_name}</span>
				<button
					onClick={handleLogout}
					className="ml-2 p-1 hover:bg-white/10 rounded-full transition-colors"
					title="Disconnect"
				>
					<LogOut className="w-3 h-3 text-slate-400 hover:text-white" />
				</button>
			</div>
		);
	}

	return (
		<button
			onClick={handleLogin}
			className="flex items-center gap-2 px-4 py-2 bg-[#1DB954] hover:bg-[#1ed760] text-black font-bold rounded-full text-xs transition-all transform hover:scale-105"
		>
			<LogIn className="w-3 h-3" />
			Connect Spotify
		</button>
	);
}
