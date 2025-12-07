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
	const [newPlaylistName, setNewPlaylistName] = useState(`ScanPlay - ${new Date().toLocaleDateString()}`);
	const [creating, setCreating] = useState(false);

	useEffect(() => {
		console.log('PlaylistSelector mounted');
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
		<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
			<div className="bg-[#0f1729] border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden flex flex-col max-h-[70vh]">
				{/* Header */}
				<div className="px-5 py-4 border-b border-white/5 flex justify-between items-center bg-[#0a0e27]/50">
					<h2 className="text-base font-bold text-white">Add to Playlist</h2>
					<button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
						<X className="w-5 h-5" />
					</button>
				</div>

				{/* Content */}
				<div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
					{mode === 'select' ? (
						<div className="space-y-3">
							<button
								onClick={() => setMode('create')}
								className="w-full p-3 rounded-xl border border-dashed border-white/20 hover:border-indigo-500/50 hover:bg-indigo-500/10 transition-all flex items-center gap-3 group"
							>
								<div className="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
									<Plus className="w-5 h-5 text-indigo-400" />
								</div>
								<div className="text-left">
									<div className="text-sm font-semibold text-white">Create New Playlist</div>
									<div className="text-xs text-slate-400">Start fresh</div>
								</div>
							</button>

							<div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-4 mb-2 px-1">
								Your Playlists
							</div>

							{loading ? (
								<div className="flex justify-center py-8">
									<Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
								</div>
							) : (
								<div className="space-y-1.5">
									{playlists.map(playlist => (
										<button
											key={playlist.id}
											onClick={() => onSelect(playlist.id)}
											className="w-full p-2.5 rounded-lg hover:bg-white/5 transition-colors flex items-center gap-3 group"
										>
											{playlist.images?.[0]?.url ? (
												<img src={playlist.images[0].url} alt={playlist.name} className="w-10 h-10 rounded-md object-cover" />
											) : (
												<div className="w-10 h-10 rounded-md bg-slate-800 flex items-center justify-center">
													<Music className="w-5 h-5 text-slate-600" />
												</div>
											)}
											<div className="flex-1 text-left min-w-0">
												<div className="text-sm font-medium text-white truncate group-hover:text-indigo-300 transition-colors">
													{playlist.name}
												</div>
												<div className="text-xs text-slate-500">
													{playlist.tracks.total} tracks
												</div>
											</div>
										</button>
									))}
								</div>
							)}
						</div>
					) : (
						<div className="space-y-4 py-2">
							<div>
								<label className="block text-xs font-medium text-slate-400 mb-2">Playlist Name</label>
								<input
									type="text"
									value={newPlaylistName}
									onChange={(e) => setNewPlaylistName(e.target.value)}
									className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
									placeholder="My Awesome Playlist"
									autoFocus
								/>
							</div>
							<div className="flex gap-2.5">
								<button
									onClick={() => setMode('select')}
									className="flex-1 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
								>
									Cancel
								</button>
								<button
									onClick={handleCreate}
									disabled={creating || !newPlaylistName.trim()}
									className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-bold transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
								>
									{creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
									Create
								</button>
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
