'use client';

import { useState, useEffect } from 'react';
import { LogOut, User, Music2 } from 'lucide-react';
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

	const handleLogin = () => {
		window.location.href = '/api/spotify/login';
	};

	const handleLogout = () => {
		clearTokens();
		setUser(null);
		onLoginChange?.(false);
	};

	if (loading) return null;

	if (user) {
		return (
			<div className="relative group">
				{/* User Avatar */}
				<button
					className="relative rounded-full overflow-hidden ring-1 ring-[#1DB954]/40 hover:ring-[#1DB954]/60 transition-all"
					style={{ width: '20px', height: '20px' }}
					title={`Connected as ${user.display_name}`}
				>
					{user.images?.[0]?.url ? (
						<img
							src={user.images[0].url}
							alt={user.display_name}
							style={{ width: '20px', height: '20px', objectFit: 'cover' }}
						/>
					) : (
						<div className="w-full h-full bg-gradient-to-br from-[#1DB954] to-emerald-600 flex items-center justify-center">
							<User className="w-2.5 h-2.5 text-white" />
						</div>
					)}
					{/* Online indicator */}
					<div className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 bg-[#1DB954] rounded-full border border-[#0a0e27]" />
				</button>

				{/* Dropdown on hover */}
				<div className="absolute right-0 top-full mt-2 w-48 bg-[#0a0e27]/95 backdrop-blur-xl border border-white/10 rounded-lg shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
					<div className="p-3 border-b border-white/10">
						<div className="text-xs font-semibold text-white/90 truncate">{user.display_name}</div>
						<div className="flex items-center gap-1 text-[10px] text-emerald-400/80 mt-0.5">
							<Music2 className="w-2.5 h-2.5" />
							<span>Connected</span>
						</div>
					</div>
					<button
						onClick={handleLogout}
						className="w-full px-3 py-2 text-left text-xs text-white/70 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
					>
						<LogOut className="w-3 h-3" />
						<span>Disconnect</span>
					</button>
				</div>
			</div>
		);
	}

	return (
		<button
			onClick={handleLogin}
			className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-[#1DB954]/20 transition-all group"
			title="Connect to Spotify"
		>
			<svg width="20" height="20" viewBox="0 0 24 24" className="opacity-60 group-hover:opacity-100 transition-opacity" aria-hidden="true">
				<path
					fill="#1DB954"
					d="M12 0C5.4 0 0 5.4 0 12c0 6.6 5.4 12 12 12s12-5.4 12-12C24 5.4 18.6 0 12 0Zm5.5 17.3c-.2.3-.5.4-.8.2-2.3-1.4-5.1-1.8-8.5-1-.3.1-.6-.1-.7-.4-.1-.3.1-.6.4-.7 3.8-.9 6.9-.5 9.4 1.1.3.2.4.5.2.8Zm1.1-3c-.2.3-.6.4-.9.2-2.7-1.7-6.9-2.2-10.1-1.2-.3.1-.7-.1-.8-.4-.1-.3.1-.7.4-.8 3.6-1.1 8.2-.6 11.3 1.4.3.1.4.5.1.8Zm.1-3.1c-3.2-1.9-8.5-2-11.6-1.1-.4.1-.8-.1-.9-.5-.1-.4.1-.8.5-.9 3.5-1 9.3-.9 12.9 1.3.3.2.4.7.2 1-.2.3-.7.4-1.1.2Z"
				/>
			</svg>
		</button>
	);
}
