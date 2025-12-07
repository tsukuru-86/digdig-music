'use client';

import { useState } from 'react';

export default function TestPreviewPage() {
	const [tracks, setTracks] = useState<any[]>([]);
	const [loading, setLoading] = useState(false);
	const [currentAudio, setCurrentAudio] = useState<HTMLAudioElement | null>(null);
	const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);

	const testSearch = async () => {
		setLoading(true);
		try {
			// Get Spotify access token
			const tokenRes = await fetch('/api/spotify/token', { method: 'POST' });
			const { access_token } = await tokenRes.json();

			// Search for popular tracks (older songs are more likely to have previews)
			const testQueries = [
				'Counting Stars OneRepublic',
				'Wake Me Up Avicii',
				'Radioactive Imagine Dragons',
				'Happy Pharrell Williams',
				'Uptown Funk Bruno Mars'
			];

			const results = [];
			for (const query of testQueries) {
				const encodedQuery = encodeURIComponent(query);
				const searchRes = await fetch(
					`https://api.spotify.com/v1/search?q=${encodedQuery}&type=track&limit=1&market=US`,
					{
						headers: { 'Authorization': `Bearer ${access_token}` }
					}
				);
				const data = await searchRes.json();
				if (data.tracks?.items?.[0]) {
					results.push(data.tracks.items[0]);
				}
			}

			setTracks(results);
		} catch (error) {
			console.error('Test failed:', error);
		} finally {
			setLoading(false);
		}
	};

	const playPreview = (previewUrl: string, trackId: string) => {
		// Stop current audio
		if (currentAudio) {
			currentAudio.pause();
			currentAudio.currentTime = 0;
		}

		if (playingTrackId === trackId) {
			// Stop if clicking the same track
			setPlayingTrackId(null);
			setCurrentAudio(null);
			return;
		}

		// Play new audio
		const audio = new Audio(previewUrl);
		audio.play();
		setCurrentAudio(audio);
		setPlayingTrackId(trackId);

		audio.onended = () => {
			setPlayingTrackId(null);
			setCurrentAudio(null);
		};
	};

	return (
		<div className="min-h-screen bg-gray-900 text-white p-8">
			<div className="max-w-4xl mx-auto">
				<h1 className="text-3xl font-bold mb-8">Spotify Preview Test</h1>

				<button
					onClick={testSearch}
					disabled={loading}
					className="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-6 rounded-lg mb-8"
				>
					{loading ? 'Loading...' : 'Test Spotify Previews'}
				</button>

				<div className="space-y-4">
					{tracks.map((track) => (
						<div
							key={track.id}
							className="bg-gray-800 rounded-lg p-4 flex items-center gap-4"
						>
							{track.album.images[0] && (
								<img
									src={track.album.images[0].url}
									alt={track.name}
									className="w-16 h-16 rounded"
								/>
							)}

							<div className="flex-1">
								<div className="font-bold">{track.name}</div>
								<div className="text-sm text-gray-400">
									{track.artists.map((a: any) => a.name).join(', ')}
								</div>
								<div className="text-xs text-gray-500 mt-1">
									Preview URL: {track.preview_url ? '✅ Available' : '❌ Not available'}
								</div>
								{track.preview_url && (
									<div className="text-xs text-blue-400 mt-1 break-all">
										{track.preview_url}
									</div>
								)}
							</div>

							{track.preview_url ? (
								<button
									onClick={() => playPreview(track.preview_url, track.id)}
									className={`${playingTrackId === track.id
										? 'bg-red-500 hover:bg-red-600'
										: 'bg-blue-500 hover:bg-blue-600'
										} text-white font-bold py-2 px-4 rounded`}
								>
									{playingTrackId === track.id ? '⏸ Stop' : '▶ Play'}
								</button>
							) : (
								<div className="text-gray-500 text-sm">No Preview</div>
							)}
						</div>
					))}
				</div>

				{tracks.length > 0 && (
					<div className="mt-8 p-4 bg-gray-800 rounded-lg">
						<h2 className="font-bold mb-2">Results Summary:</h2>
						<div className="text-sm">
							Total tracks: {tracks.length}
							<br />
							With preview: {tracks.filter(t => t.preview_url).length}
							<br />
							Without preview: {tracks.filter(t => !t.preview_url).length}
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
