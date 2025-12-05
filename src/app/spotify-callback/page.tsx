import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import SpotifyCallbackContent from '@/components/SpotifyCallbackContent';

export default function SpotifyCallback() {
	return (
		<Suspense fallback={
			<div className="min-h-screen bg-[#0a0e27] flex items-center justify-center text-white">
				<div className="text-center space-y-4">
					<Loader2 className="w-10 h-10 animate-spin mx-auto text-indigo-500" />
					<h1 className="text-xl font-bold">Loading...</h1>
				</div>
			</div>
		}>
			<SpotifyCallbackContent />
		</Suspense>
	);
}
