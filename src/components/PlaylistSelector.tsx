'use client';

import { useState, useEffect } from 'react';
import { X, Plus, Music, Loader2, Check } from 'lucide-react';
import { getUserPlaylists, SpotifyPlaylist, createPlaylist } from '@/lib/spotify-user';

interface PlaylistSelectorProps {
	userId: string;
	onSelect: (playlistId: string) => void;
	onClose: () => void;
}

export default function PlaylistSelector({ userId, onSelect, onClose }: PlaylistSelectorProps) {
	const [playlists, setPlaylists] = useState<SpotifyPlaylist[]>([]);
	const [loading, setLoading] = useState(true);
	const [mode, setMode] = useState<'select' | 'create'>('select');
	const [newPlaylistName, setNewPlaylistName] = useState(`Pic2Play - ${new Date().toLocaleDateString()}`);
	const [creating, setCreating] = useState(false);

	useEffect(() => {
		loadPlaylists();
	}, []);

	const loadPlaylists = async () => {
		try {
			const list = await getUserPlaylists(userId);
			setPlaylists(list);
		} catch (error) {
			console.error('Failed to load playlists', error);
		} finally {
			setLoading(false);
		}
	};

	const handleCreate = async () => {
		if (!newPlaylistName.trim()) return;
		setCreating(true);
		try {
			const playlist = await createPlaylist(userId, newPlaylistName);
			onSelect(playlist.id);
		} catch (error) {
			console.error('Failed to create playlist', error);
			alert('Failed to create playlist');
			setCreating(false);
		}
	};

	return (
		<div
			style={{
				position: 'fixed',
				inset: 0,
				zIndex: 9999,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				backgroundColor: 'rgba(0, 0, 0, 0.8)',
				backdropFilter: 'blur(4px)',
				padding: '16px',
			}}
			onClick={onClose}
		>
			<div
				style={{
					backgroundColor: '#0f1729',
					border: '1px solid rgba(255, 255, 255, 0.1)',
					borderRadius: '16px',
					width: '100%',
					maxWidth: '384px',
					boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
					overflow: 'hidden',
					display: 'flex',
					flexDirection: 'column',
					maxHeight: '70vh',
					color: '#ffffff',
					fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
				}}
				onClick={(e) => e.stopPropagation()}
			>
				{/* Header */}
				<div
					style={{
						padding: '16px 20px',
						borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
						backgroundColor: 'rgba(10, 14, 39, 0.5)',
					}}
				>
					<h2 style={{ fontSize: '16px', fontWeight: 700, color: '#ffffff', margin: 0 }}>Add to Playlist</h2>
					<button
						onClick={onClose}
						style={{
							background: 'none',
							border: 'none',
							cursor: 'pointer',
							padding: '4px',
							color: '#94a3b8',
						}}
					>
						<X style={{ width: '20px', height: '20px' }} />
					</button>
				</div>

				{/* Content */}
				<div
					style={{
						flex: 1,
						overflowY: 'auto',
						padding: '16px',
					}}
				>
					{mode === 'select' ? (
						<div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
							{/* Create New Playlist Button */}
							<button
								onClick={() => setMode('create')}
								style={{
									width: '100%',
									padding: '12px',
									borderRadius: '12px',
									border: '1px dashed rgba(255, 255, 255, 0.2)',
									background: 'transparent',
									cursor: 'pointer',
									display: 'flex',
									alignItems: 'center',
									gap: '12px',
									transition: 'all 0.2s',
								}}
							>
								<div
									style={{
										width: '40px',
										height: '40px',
										borderRadius: '8px',
										backgroundColor: 'rgba(99, 102, 241, 0.2)',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										flexShrink: 0,
									}}
								>
									<Plus style={{ width: '20px', height: '20px', color: '#818cf8' }} />
								</div>
								<div style={{ textAlign: 'left' }}>
									<div style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>Create New Playlist</div>
									<div style={{ fontSize: '12px', color: '#94a3b8' }}>Start fresh</div>
								</div>
							</button>

							{/* Your Playlists Label */}
							<div
								style={{
									fontSize: '10px',
									fontWeight: 700,
									color: '#64748b',
									textTransform: 'uppercase',
									letterSpacing: '0.05em',
									marginTop: '8px',
									marginBottom: '4px',
									paddingLeft: '4px',
								}}
							>
								Your Playlists
							</div>

							{/* Loading */}
							{loading ? (
								<div style={{ display: 'flex', justifyContent: 'center', padding: '32px 0' }}>
									<Loader2 style={{ width: '24px', height: '24px', color: '#6366f1', animation: 'spin 1s linear infinite' }} />
								</div>
							) : (
								<div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
									{playlists.map(playlist => (
										<button
											key={playlist.id}
											onClick={() => onSelect(playlist.id)}
											style={{
												width: '100%',
												padding: '10px',
												borderRadius: '8px',
												border: 'none',
												background: 'transparent',
												cursor: 'pointer',
												display: 'flex',
												alignItems: 'center',
												gap: '12px',
												transition: 'background 0.2s',
											}}
											onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)'}
											onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
										>
											{playlist.images?.[0]?.url ? (
												<img
													src={playlist.images[0].url}
													alt={playlist.name}
													style={{
														width: '40px',
														height: '40px',
														borderRadius: '6px',
														objectFit: 'cover',
														flexShrink: 0,
													}}
												/>
											) : (
												<div
													style={{
														width: '40px',
														height: '40px',
														borderRadius: '6px',
														backgroundColor: '#1e293b',
														display: 'flex',
														alignItems: 'center',
														justifyContent: 'center',
														flexShrink: 0,
													}}
												>
													<Music style={{ width: '20px', height: '20px', color: '#475569' }} />
												</div>
											)}
											<div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
												<div
													style={{
														fontSize: '14px',
														fontWeight: 500,
														color: '#ffffff',
														overflow: 'hidden',
														textOverflow: 'ellipsis',
														whiteSpace: 'nowrap',
													}}
												>
													{playlist.name}
												</div>
												<div style={{ fontSize: '12px', color: '#64748b' }}>
													{playlist.items?.total ?? playlist.tracks?.total ?? 0} tracks
												</div>
											</div>
										</button>
									))}
								</div>
							)}
						</div>
					) : (
						<div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '8px 0' }}>
							<div>
								<label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#94a3b8', marginBottom: '8px' }}>
									Playlist Name
								</label>
								<input
									type="text"
									value={newPlaylistName}
									onChange={(e) => setNewPlaylistName(e.target.value)}
									style={{
										width: '100%',
										backgroundColor: 'rgba(15, 23, 42, 0.5)',
										border: '1px solid rgba(255, 255, 255, 0.1)',
										borderRadius: '8px',
										padding: '12px',
										fontSize: '14px',
										color: '#ffffff',
										outline: 'none',
										boxSizing: 'border-box',
									}}
									placeholder="My Awesome Playlist"
									autoFocus
								/>
							</div>
							<div style={{ display: 'flex', gap: '10px' }}>
								<button
									onClick={() => setMode('select')}
									style={{
										flex: 1,
										padding: '10px',
										borderRadius: '8px',
										border: 'none',
										background: 'transparent',
										fontSize: '14px',
										fontWeight: 500,
										color: '#94a3b8',
										cursor: 'pointer',
									}}
								>
									Cancel
								</button>
								<button
									onClick={handleCreate}
									disabled={creating || !newPlaylistName.trim()}
									style={{
										flex: 1,
										padding: '10px',
										borderRadius: '8px',
										border: 'none',
										backgroundColor: creating || !newPlaylistName.trim() ? 'rgba(99, 102, 241, 0.5)' : '#4f46e5',
										fontSize: '14px',
										fontWeight: 700,
										color: '#ffffff',
										cursor: creating || !newPlaylistName.trim() ? 'not-allowed' : 'pointer',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										gap: '8px',
									}}
								>
									{creating ? (
										<Loader2 style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} />
									) : (
										<Check style={{ width: '16px', height: '16px' }} />
									)}
									Create
								</button>
							</div>
						</div>
					)}
				</div>
			</div>

			{/* CSS for spin animation */}
			<style>{`
				@keyframes spin {
					from { transform: rotate(0deg); }
					to { transform: rotate(360deg); }
				}
			`}</style>
		</div>
	);
}
