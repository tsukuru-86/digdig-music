'use client';

import { Loader2, Sparkles } from 'lucide-react';

interface LoadingOverlayProps {
	isVisible: boolean;
	message: string;
	progress?: number;
}

export default function LoadingOverlay({ isVisible, message, progress }: LoadingOverlayProps) {
	console.log('LoadingOverlay rendering, isVisible:', isVisible);
	if (!isVisible) return null;

	return (
		<div
			className="fixed inset-0 flex items-center justify-center backdrop-blur-xl"
			style={{
				zIndex: 99999,
				backgroundColor: 'rgba(10, 14, 39, 0.95)',
				position: 'fixed',
				top: 0,
				left: 0,
				right: 0,
				bottom: 0
			}}
		>
			<div className="relative flex flex-col items-center w-64">
				{/* Spinning Cosmic Orbs */}
				<div className="relative w-32 h-32 mb-8">
					<div className="absolute inset-0 rounded-full border-t-4 border-l-4 border-transparent border-t-indigo-500 border-l-violet-500 animate-spin" style={{ animationDuration: '1.5s' }} />
					<div className="absolute inset-2 rounded-full border-r-4 border-b-4 border-transparent border-r-fuchsia-500 border-b-blue-500 animate-spin" style={{ animationDuration: '2s', animationDirection: 'reverse' }} />
					<div className="absolute inset-0 flex items-center justify-center">
						<Sparkles className="w-10 h-10 text-white animate-pulse" />
					</div>

					{/* Glow */}
					<div className="absolute inset-0 bg-violet-500/20 blur-3xl rounded-full animate-pulse" />
				</div>

				{/* Text */}
				<h3 className="text-2xl font-bold text-white mb-2 animate-pulse text-center">{message}</h3>

				{/* Progress Bar */}
				{typeof progress === 'number' && (
					<div className="w-full mt-4">
						<div className="flex justify-between text-xs text-slate-400 mb-2 font-mono">
							<span>PROCESSING</span>
							<span>{Math.round(progress)}%</span>
						</div>
						<div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
							<div
								className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 transition-all duration-300 ease-out"
								style={{ width: `${progress}%` }}
							/>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
