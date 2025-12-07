'use client';

import { useEffect, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, X } from 'lucide-react';
import Image from 'next/image';
import { getValidAccessToken } from '@/lib/spotify-user';
import {
	initializePlayer,
	subscribeToPlayerState,
	playTrack as playTrackUtil,
	togglePlayPause,
	skipToNext,
	skipToPrevious,
	PlayerState
} from '@/lib/spotify-player';

export default function SpotifyPlayer() {
	const [isReady, setIsReady] = useState(false);
	const [playerState, setPlayerState] = useState<PlayerState | null>(null);
	const [isMinimized, setIsMinimized] = useState(false);

	useEffect(() => {
		const init = async () => {
			const connected = await initializePlayer(getValidAccessToken);
			setIsReady(connected);
		};

		init();

		const unsubscribe = subscribeToPlayerState((state) => {
			setPlayerState(state);
		});

		return () => {
			unsubscribe();
		};
	}, []);

	if (!isReady || !playerState?.currentTrack) {
		return null;
	}

	const track = playerState.currentTrack;
	const coverUrl = track.album.images[0]?.url;
	const artistNames = track.artists.map((a: { name: string }) => a.name).join(', ');

	if (isMinimized) {
		return (
			<div className="fixed bottom-4 right-4 z-50">
				<button
					onClick={() => setIsMinimized(false)}
					className="aurora-btn aurora-btn-primary p-3 rounded-full shadow-2xl"
				>
					{playerState.isPlaying ? (
						<Pause className="w-5 h-5 fill-current" />
					) : (
						<Play className="w-5 h-5 fill-current" />
					)}
				</button>
			</div>
		);
	}

	return (
		<div className="fixed bottom-0 left-0 right-0 z-50 bg-[#0a0e27]/95 backdrop-blur-xl border-t border-white/10">
			<div className="max-w-7xl mx-auto px-4 py-3">
				<div className="flex items-center gap-4">
					{/* Track Info */}
					<div className="flex items-center gap-3 flex-1 min-w-0">
						{coverUrl && (
							<div className="relative w-14 h-14 rounded-lg overflow-hidden flex-shrink-0 border border-white/10">
								<Image
									src={coverUrl}
									alt={track.name}
									fill
									sizes="56px"
									className="object-cover"
								/>
							</div>
						)}
						<div className="min-w-0 flex-1">
							<div className="font-semibold text-white truncate text-sm">
								{track.name}
							</div>
							<div className="text-xs text-slate-400 truncate">
								{artistNames}
							</div>
						</div>
					</div>

					{/* Playback Controls */}
					<div className="flex items-center gap-2">
						<button
							onClick={skipToPrevious}
							className="p-2 hover:bg-white/10 rounded-full transition-colors"
							title="Previous"
						>
							<SkipBack className="w-5 h-5 text-white/70 hover:text-white" />
						</button>
						<button
							onClick={togglePlayPause}
							className="p-3 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
							title={playerState.isPlaying ? 'Pause' : 'Play'}
						>
							{playerState.isPlaying ? (
								<Pause className="w-5 h-5 text-white fill-current" />
							) : (
								<Play className="w-5 h-5 text-white fill-current" />
							)}
						</button>
						<button
							onClick={skipToNext}
							className="p-2 hover:bg-white/10 rounded-full transition-colors"
							title="Next"
						>
							<SkipForward className="w-5 h-5 text-white/70 hover:text-white" />
						</button>
					</div>

					{/* Volume & Minimize */}
					<div className="flex items-center gap-2">
						<Volume2 className="w-4 h-4 text-slate-400" />
						<button
							onClick={() => setIsMinimized(true)}
							className="p-2 hover:bg-white/10 rounded-full transition-colors ml-2"
							title="Minimize"
						>
							<X className="w-4 h-4 text-slate-400 hover:text-white" />
						</button>
					</div>
				</div>

				{/* Progress Bar */}
				<div className="mt-2">
					<div className="h-1 bg-white/10 rounded-full overflow-hidden">
						<div
							className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-300"
							style={{
								width: `${(playerState.position / playerState.duration) * 100}%`
							}}
						/>
					</div>
				</div>
			</div>
		</div>
	);
}
