'use client';

import { useState, useEffect } from 'react';
import { Settings } from 'lucide-react';
import { getValidAccessToken, getUserProfile, clearTokens } from '@/lib/spotify-user';
import { initializeMusicKit, getMusicUserToken } from '@/lib/apple-music';

interface SettingsModalProps {
	isOpen: boolean;
	onClose: () => void;
}

const APPLE_STORAGE_KEY = 'apple_music_user_token';

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
	const [spotifyConnected, setSpotifyConnected] = useState(false);
	const [spotifyUser, setSpotifyUser] = useState<any>(null);
	const [appleMusicConnected, setAppleMusicConnected] = useState(false);
	const [loading, setLoading] = useState(true);
	const [appleMusicLoading, setAppleMusicLoading] = useState(false);

	useEffect(() => {
		if (isOpen) {
			checkConnections();
		}
	}, [isOpen]);

	const checkConnections = async () => {
		setLoading(true);

		// Check Spotify
		const token = await getValidAccessToken();
		if (token) {
			const profile = await getUserProfile();
			if (profile) {
				setSpotifyConnected(true);
				setSpotifyUser(profile);
			}
		} else {
			setSpotifyConnected(false);
			setSpotifyUser(null);
		}

		// Check Apple Music
		const appleMusicToken = getMusicUserToken();
		setAppleMusicConnected(!!appleMusicToken);

		setLoading(false);
	};

	const handleSpotifyConnect = () => {
		window.location.href = '/api/spotify/login';
	};

	const handleSpotifyDisconnect = () => {
		clearTokens();
		setSpotifyConnected(false);
		setSpotifyUser(null);
	};

	const handleAppleMusicConnect = async () => {
		setAppleMusicLoading(true);
		try {
			const music = await initializeMusicKit();
			const musicUserToken = await music.authorize();
			if (musicUserToken) {
				localStorage.setItem(APPLE_STORAGE_KEY, musicUserToken);
				setAppleMusicConnected(true);
			}
		} catch (error: any) {
			console.error('Apple Music auth failed:', error);
			alert(`Apple Music connection failed: ${error?.message || 'Unknown error'}`);
		} finally {
			setAppleMusicLoading(false);
		}
	};

	const handleAppleMusicDisconnect = () => {
		localStorage.removeItem(APPLE_STORAGE_KEY);
		setAppleMusicConnected(false);
	};

	if (!isOpen) return null;

	return (
		<div
			style={{
				position: 'fixed',
				inset: 0,
				zIndex: 200,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				padding: '16px',
			}}
			onClick={onClose}
		>
			{/* Backdrop */}
			<div
				style={{
					position: 'absolute',
					inset: 0,
					backgroundColor: 'rgba(0, 0, 0, 0.8)',
				}}
			/>

			{/* Modal Container */}
			<div
				style={{
					position: 'relative',
					width: '100%',
					maxWidth: '400px',
					backgroundColor: '#f2f2f7',
					borderRadius: '24px',
					overflow: 'hidden',
					boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
					color: '#000000',
					fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
				}}
				onClick={(e) => e.stopPropagation()}
			>
				{/* Header */}
				<div
					style={{
						position: 'relative',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						padding: '16px',
					}}
				>
					<button
						onClick={onClose}
						style={{
							position: 'absolute',
							left: '16px',
							width: '32px',
							height: '32px',
							backgroundColor: '#e5e5ea',
							borderRadius: '50%',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							border: 'none',
							cursor: 'pointer',
						}}
					>
						<svg width="14" height="14" viewBox="0 0 14 14" fill="none">
							<path
								d="M1 1L13 13M1 13L13 1"
								stroke="#8e8e93"
								strokeWidth="2"
								strokeLinecap="round"
							/>
						</svg>
					</button>
					<h1 style={{ fontSize: '17px', fontWeight: 600, color: '#000000', margin: 0 }}>設定</h1>
				</div>

				{/* Content */}
				<div style={{ padding: '0 16px 24px 16px' }}>
					{/* Section Title */}
					<h2 style={{ fontSize: '13px', color: '#86868b', fontWeight: 400, marginBottom: '8px', paddingLeft: '4px' }}>
						ストリーミング
					</h2>

					{/* Apple Music Card */}
					<div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '16px', marginBottom: '12px' }}>
						<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
							<div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
								{/* Apple Music Icon */}
								<div style={{
									width: '48px',
									height: '48px',
									borderRadius: '12px',
									background: 'linear-gradient(180deg, #fc5c7d 0%, #e73c4e 100%)',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									flexShrink: 0,
								}}>
									<svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
										<path d="M9 18V6.5L18 4.5V16" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
										<circle cx="6" cy="18" r="3" fill="white" />
										<circle cx="15" cy="16" r="3" fill="white" />
									</svg>
								</div>
								<div>
									<span style={{ fontSize: '17px', fontWeight: 600, color: '#000000', display: 'block' }}>Apple Music</span>
									{appleMusicConnected && (
										<span style={{ fontSize: '13px', color: '#86868b' }}>接続済み</span>
									)}
								</div>
							</div>

							{/* Connect/Disconnect Button */}
							{appleMusicConnected ? (
								<button
									onClick={handleAppleMusicDisconnect}
									style={{
										padding: '8px 16px',
										backgroundColor: '#f2f2f7',
										borderRadius: '20px',
										fontSize: '15px',
										color: '#ff3b30',
										fontWeight: 500,
										border: 'none',
										cursor: 'pointer',
									}}
								>
									接続解除
								</button>
							) : (
								<button
									onClick={handleAppleMusicConnect}
									disabled={appleMusicLoading}
									style={{
										padding: '8px 16px',
										background: 'linear-gradient(135deg, #fc5c7d, #e73c4e)',
										borderRadius: '20px',
										fontSize: '15px',
										color: '#ffffff',
										fontWeight: 500,
										border: 'none',
										cursor: appleMusicLoading ? 'wait' : 'pointer',
										opacity: appleMusicLoading ? 0.7 : 1,
									}}
								>
									{appleMusicLoading ? '接続中...' : '接続'}
								</button>
							)}
						</div>
					</div>

					{/* Spotify Card */}
					<div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '16px' }}>
						<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
							<div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
								{/* Spotify Icon */}
								<div style={{
									width: '48px',
									height: '48px',
									borderRadius: '12px',
									backgroundColor: '#1db954',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									flexShrink: 0,
								}}>
									<svg width="28" height="28" viewBox="0 0 24 24" fill="white">
										<path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424a.622.622 0 01-.857.207c-2.348-1.435-5.304-1.76-8.785-.964a.622.622 0 11-.277-1.214c3.809-.87 7.076-.496 9.712 1.115a.622.622 0 01.207.856zm1.224-2.719a.779.779 0 01-1.072.257c-2.687-1.652-6.785-2.131-9.965-1.166a.779.779 0 01-.451-1.491c3.632-1.102 8.147-.568 11.234 1.329a.779.779 0 01.254 1.071zm.105-2.835c-3.223-1.914-8.54-2.09-11.618-1.156a.935.935 0 11-.542-1.79c3.532-1.072 9.404-.865 13.115 1.338a.935.935 0 01-.955 1.608z" />
									</svg>
								</div>
								<div>
									<span style={{ fontSize: '17px', fontWeight: 600, color: '#000000', display: 'block' }}>Spotify</span>
									{spotifyConnected && spotifyUser && (
										<span style={{ fontSize: '13px', color: '#86868b' }}>{spotifyUser.display_name}</span>
									)}
								</div>
							</div>

							{/* Connect/Disconnect Button */}
							{loading ? (
								<div style={{ width: '64px', height: '32px', backgroundColor: '#f2f2f7', borderRadius: '16px' }} />
							) : spotifyConnected ? (
								<button
									onClick={handleSpotifyDisconnect}
									style={{
										padding: '6px 16px',
										backgroundColor: '#f2f2f7',
										borderRadius: '16px',
										fontSize: '15px',
										color: '#ff3b30',
										fontWeight: 500,
										border: 'none',
										cursor: 'pointer',
									}}
								>
									切断
								</button>
							) : (
								<button
									onClick={handleSpotifyConnect}
									style={{
										padding: '6px 16px',
										backgroundColor: '#f2f2f7',
										borderRadius: '16px',
										fontSize: '15px',
										color: '#007aff',
										fontWeight: 500,
										border: 'none',
										cursor: 'pointer',
									}}
								>
									接続
								</button>
							)}
						</div>

						{spotifyConnected && (
							<div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '0.5px solid #e5e5ea', display: 'flex', alignItems: 'center', gap: '8px' }}>
								<div style={{ width: '8px', height: '8px', backgroundColor: '#34c759', borderRadius: '50%' }} />
								<span style={{ fontSize: '13px', color: '#34c759' }}>接続済み</span>
							</div>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}

// Settings Button Component
export function SettingsButton({ onClick }: { onClick: () => void }) {
	return (
		<button
			onClick={onClick}
			className="w-7 h-7 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 transition-all group"
			title="設定"
		>
			<Settings className="w-3.5 h-3.5 text-white/50 group-hover:text-white/80 transition-colors" />
		</button>
	);
}
