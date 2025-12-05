import { Scan, Settings } from 'lucide-react';
import SpotifyAuth from './SpotifyAuth';

interface HeaderProps {
	onOpenSettings: () => void;
}

export default function AppHeader({ onOpenSettings }: HeaderProps) {
	return (
		<nav className="fixed top-0 left-0 right-0 z-50 px-6 py-4 bg-slate-900/80 backdrop-blur-xl border-b border-white/10 transition-all duration-300">
			<div className="w-[95%] lg:w-[60%] mx-auto flex items-center justify-between">
				<div className="flex items-center gap-3 group cursor-pointer">
					<div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:shadow-indigo-500/40 transition-all duration-300 group-hover:scale-105">
						<Scan className="w-6 h-6 text-white" />
					</div>
					<span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60 group-hover:to-white transition-all duration-300">
						ScanPlay
					</span>
				</div>

				<div className="flex items-center gap-4">
					<SpotifyAuth />
					<button
						onClick={onOpenSettings}
						className="p-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all duration-300 border border-transparent hover:border-white/10 group"
						aria-label="Settings"
					>
						<Settings className="w-5 h-5 group-hover:rotate-90 transition-transform duration-500" />
					</button>
				</div>
			</div>
		</nav>
	);
}
