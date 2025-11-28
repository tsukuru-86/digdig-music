'use client';

import { useState, useEffect } from 'react';
import { X, Save, Key } from 'lucide-react';
import { API_CONFIG } from '@/config/api-config';

interface SettingsModalProps {
	isOpen: boolean;
	onClose: () => void;
	onSave: () => void;
}

export default function SettingsModal({ isOpen, onClose, onSave }: SettingsModalProps) {
	const [spotifyClientId, setSpotifyClientId] = useState('');
	const [spotifyClientSecret, setSpotifyClientSecret] = useState('');
	const [geminiApiKey, setGeminiApiKey] = useState('');

	useEffect(() => {
		if (isOpen) {
			setSpotifyClientId(localStorage.getItem('spotify_client_id') || API_CONFIG.spotify.clientId);
			setSpotifyClientSecret(localStorage.getItem('spotify_client_secret') || API_CONFIG.spotify.clientSecret);
			setGeminiApiKey(localStorage.getItem('gemini_api_key') || API_CONFIG.gemini.apiKey);
		}
	}, [isOpen]);

	const handleSave = () => {
		localStorage.setItem('spotify_client_id', spotifyClientId);
		localStorage.setItem('spotify_client_secret', spotifyClientSecret);
		localStorage.setItem('gemini_api_key', geminiApiKey);
		onSave();
		onClose();
	};

	if (!isOpen) return null;

	return (
		<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
			<div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
				<div className="p-6 border-b border-zinc-800 flex justify-between items-center">
					<h2 className="text-xl font-bold text-white flex items-center gap-2">
						<Key className="w-5 h-5 text-[#1DB954]" />
						API Settings
					</h2>
					<button
						onClick={onClose}
						className="text-zinc-400 hover:text-white transition-colors"
					>
						<X className="w-6 h-6" />
					</button>
				</div>

				<div className="p-6 space-y-6">
					<div className="space-y-4">
						<h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">Spotify API</h3>
						<div className="space-y-2">
							<label className="block text-sm text-zinc-300">Client ID</label>
							<input
								type="text"
								value={spotifyClientId}
								onChange={(e) => setSpotifyClientId(e.target.value)}
								className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#1DB954] transition-colors"
								placeholder="Enter Spotify Client ID"
							/>
						</div>
						<div className="space-y-2">
							<label className="block text-sm text-zinc-300">Client Secret</label>
							<input
								type="password"
								value={spotifyClientSecret}
								onChange={(e) => setSpotifyClientSecret(e.target.value)}
								className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#1DB954] transition-colors"
								placeholder="Enter Spotify Client Secret"
							/>
						</div>
					</div>

					<div className="space-y-4">
						<h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">Google Gemini API</h3>
						<div className="space-y-2">
							<label className="block text-sm text-zinc-300">API Key</label>
							<input
								type="password"
								value={geminiApiKey}
								onChange={(e) => setGeminiApiKey(e.target.value)}
								className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#1DB954] transition-colors"
								placeholder="Enter Gemini API Key"
							/>
						</div>
					</div>
				</div>

				<div className="p-6 border-t border-zinc-800 bg-zinc-900/50">
					<button
						onClick={handleSave}
						className="w-full bg-[#1DB954] hover:bg-[#1ed760] text-black font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all transform active:scale-95"
					>
						<Save className="w-5 h-5" />
						Save Settings
					</button>
				</div>
			</div>
		</div>
	);
}
