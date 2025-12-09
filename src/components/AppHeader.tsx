import { Scan, Settings } from 'lucide-react';
import SpotifyAuth from './SpotifyAuth';

interface HeaderProps {
	onOpenSettings: () => void;
}

export default function AppHeader({ onOpenSettings }: HeaderProps) {
	return (
		<nav className="fixed top-0 left-0 right-0 z-50 px-6 py-4 bg-[#0a0e27]/80 backdrop-blur-2xl border-b border-white/[0.06] transition-all duration-300">
			<div className="w-[95%] lg:w-[60%] mx-auto flex items-center justify-between">
				<div className="flex items-center gap-3 group cursor-pointer">
					<div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/30 to-fuchsia-500/30 backdrop-blur-xl border border-white/10 flex items-center justify-center shadow-lg shadow-violet-500/10 group-hover:shadow-violet-500/20 transition-all duration-300 group-hover:scale-105">
						<Scan className="w-5 h-5 text-white" />
					</div>
					<span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70 group-hover:to-white transition-all duration-300">
						Pic2Play
					</span>
				</div>

				<div className="flex items-center gap-3">
					<SpotifyAuth />
					<button
						onClick={onOpenSettings}
						className="aurora-btn aurora-btn-ghost p-2.5 !rounded-xl !px-2.5"
						aria-label="Settings"
					>
						<Settings className="w-4 h-4 group-hover:rotate-90 transition-transform duration-500" />
					</button>
				</div>
			</div>
		</nav>
	);
}
