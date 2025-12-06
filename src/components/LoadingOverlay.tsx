'use client';

import { useState, useEffect } from 'react';

interface LoadingOverlayProps {
	isVisible: boolean;
	message: string;
	progress?: number;
}

// メッシュグリッドの図形を生成
const generateMeshCube = (divisions: number, size: number) => {
	const edges: { x1: number; y1: number; z1: number; x2: number; y2: number; z2: number }[] = [];
	const step = (size * 2) / divisions;
	
	// 6面それぞれにグリッドを生成
	for (let i = 0; i <= divisions; i++) {
		for (let j = 0; j <= divisions; j++) {
			const u = -size + i * step;
			const v = -size + j * step;
			
			// 前面 (z = size)
			if (i < divisions) edges.push({ x1: u, y1: v, z1: size, x2: u + step, y2: v, z2: size });
			if (j < divisions) edges.push({ x1: u, y1: v, z1: size, x2: u, y2: v + step, z2: size });
			
			// 背面 (z = -size)
			if (i < divisions) edges.push({ x1: u, y1: v, z1: -size, x2: u + step, y2: v, z2: -size });
			if (j < divisions) edges.push({ x1: u, y1: v, z1: -size, x2: u, y2: v + step, z2: -size });
			
			// 上面 (y = size)
			if (i < divisions) edges.push({ x1: u, y1: size, z1: v, x2: u + step, y2: size, z2: v });
			if (j < divisions) edges.push({ x1: u, y1: size, z1: v, x2: u, y2: size, z2: v + step });
			
			// 下面 (y = -size)
			if (i < divisions) edges.push({ x1: u, y1: -size, z1: v, x2: u + step, y2: -size, z2: v });
			if (j < divisions) edges.push({ x1: u, y1: -size, z1: v, x2: u, y2: -size, z2: v + step });
			
			// 右面 (x = size)
			if (i < divisions) edges.push({ x1: size, y1: u, z1: v, x2: size, y2: u + step, z2: v });
			if (j < divisions) edges.push({ x1: size, y1: u, z1: v, x2: size, y2: u, z2: v + step });
			
			// 左面 (x = -size)
			if (i < divisions) edges.push({ x1: -size, y1: u, z1: v, x2: -size, y2: u + step, z2: v });
			if (j < divisions) edges.push({ x1: -size, y1: u, z1: v, x2: -size, y2: u, z2: v + step });
		}
	}
	return edges;
};

const generateMeshSphere = (latDivisions: number, lonDivisions: number, radius: number) => {
	const edges: { x1: number; y1: number; z1: number; x2: number; y2: number; z2: number }[] = [];
	
	for (let i = 0; i <= latDivisions; i++) {
		const phi1 = (i / latDivisions) * Math.PI;
		const phi2 = ((i + 1) / latDivisions) * Math.PI;
		
		for (let j = 0; j < lonDivisions; j++) {
			const theta1 = (j / lonDivisions) * Math.PI * 2;
			const theta2 = ((j + 1) / lonDivisions) * Math.PI * 2;
			
			const x1 = radius * Math.sin(phi1) * Math.cos(theta1);
			const y1 = radius * Math.cos(phi1);
			const z1 = radius * Math.sin(phi1) * Math.sin(theta1);
			
			const x2 = radius * Math.sin(phi1) * Math.cos(theta2);
			const y2 = radius * Math.cos(phi1);
			const z2 = radius * Math.sin(phi1) * Math.sin(theta2);
			
			// 緯度方向
			edges.push({ x1, y1, z1, x2, y2, z2 });
			
			// 経度方向
			if (i < latDivisions) {
				const x3 = radius * Math.sin(phi2) * Math.cos(theta1);
				const y3 = radius * Math.cos(phi2);
				const z3 = radius * Math.sin(phi2) * Math.sin(theta1);
				edges.push({ x1, y1, z1, x2: x3, y2: y3, z2: z3 });
			}
		}
	}
	return edges;
};

const generateMeshTorus = (majorDivisions: number, minorDivisions: number, R: number, r: number) => {
	const edges: { x1: number; y1: number; z1: number; x2: number; y2: number; z2: number }[] = [];
	
	for (let i = 0; i < majorDivisions; i++) {
		const u1 = (i / majorDivisions) * Math.PI * 2;
		const u2 = ((i + 1) / majorDivisions) * Math.PI * 2;
		
		for (let j = 0; j < minorDivisions; j++) {
			const v1 = (j / minorDivisions) * Math.PI * 2;
			const v2 = ((j + 1) / minorDivisions) * Math.PI * 2;
			
			const getPoint = (u: number, v: number) => ({
				x: (R + r * Math.cos(v)) * Math.cos(u),
				y: r * Math.sin(v),
				z: (R + r * Math.cos(v)) * Math.sin(u),
			});
			
			const p1 = getPoint(u1, v1);
			const p2 = getPoint(u1, v2);
			const p3 = getPoint(u2, v1);
			
			edges.push({ x1: p1.x, y1: p1.y, z1: p1.z, x2: p2.x, y2: p2.y, z2: p2.z });
			edges.push({ x1: p1.x, y1: p1.y, z1: p1.z, x2: p3.x, y2: p3.y, z2: p3.z });
		}
	}
	return edges;
};

const generateMeshOctahedron = (divisions: number, size: number) => {
	const edges: { x1: number; y1: number; z1: number; x2: number; y2: number; z2: number }[] = [];
	
	// 8つの三角面にグリッドを生成
	const faces = [
		[{ x: 0, y: size, z: 0 }, { x: size, y: 0, z: 0 }, { x: 0, y: 0, z: size }],
		[{ x: 0, y: size, z: 0 }, { x: 0, y: 0, z: size }, { x: -size, y: 0, z: 0 }],
		[{ x: 0, y: size, z: 0 }, { x: -size, y: 0, z: 0 }, { x: 0, y: 0, z: -size }],
		[{ x: 0, y: size, z: 0 }, { x: 0, y: 0, z: -size }, { x: size, y: 0, z: 0 }],
		[{ x: 0, y: -size, z: 0 }, { x: 0, y: 0, z: size }, { x: size, y: 0, z: 0 }],
		[{ x: 0, y: -size, z: 0 }, { x: -size, y: 0, z: 0 }, { x: 0, y: 0, z: size }],
		[{ x: 0, y: -size, z: 0 }, { x: 0, y: 0, z: -size }, { x: -size, y: 0, z: 0 }],
		[{ x: 0, y: -size, z: 0 }, { x: size, y: 0, z: 0 }, { x: 0, y: 0, z: -size }],
	];
	
	faces.forEach(([v0, v1, v2]) => {
		for (let i = 0; i <= divisions; i++) {
			for (let j = 0; j <= divisions - i; j++) {
				const t1 = i / divisions;
				const t2 = j / divisions;
				const t3 = 1 - t1 - t2;
				
				const x = v0.x * t3 + v1.x * t1 + v2.x * t2;
				const y = v0.y * t3 + v1.y * t1 + v2.y * t2;
				const z = v0.z * t3 + v1.z * t1 + v2.z * t2;
				
				if (i < divisions && j <= divisions - i - 1) {
					const nt1 = (i + 1) / divisions;
					const nx = v0.x * (1 - nt1 - t2) + v1.x * nt1 + v2.x * t2;
					const ny = v0.y * (1 - nt1 - t2) + v1.y * nt1 + v2.y * t2;
					const nz = v0.z * (1 - nt1 - t2) + v1.z * nt1 + v2.z * t2;
					edges.push({ x1: x, y1: y, z1: z, x2: nx, y2: ny, z2: nz });
				}
				
				if (j < divisions - i) {
					const nt2 = (j + 1) / divisions;
					const nx = v0.x * (1 - t1 - nt2) + v1.x * t1 + v2.x * nt2;
					const ny = v0.y * (1 - t1 - nt2) + v1.y * t1 + v2.y * nt2;
					const nz = v0.z * (1 - t1 - nt2) + v1.z * t1 + v2.z * nt2;
					edges.push({ x1: x, y1: y, z1: z, x2: nx, y2: ny, z2: nz });
				}
			}
		}
	});
	
	return edges;
};

type ShapeName = 'cube' | 'sphere' | 'torus' | 'octahedron';

// トポロジーモーフィング
const MorphingTopology = () => {
	const [shapeIndex, setShapeIndex] = useState(0);
	const shapeNames: ShapeName[] = ['cube', 'sphere', 'torus', 'octahedron'];
	
	useEffect(() => {
		const interval = setInterval(() => {
			setShapeIndex((prev) => (prev + 1) % shapeNames.length);
		}, 2500); // 2.5秒に短縮
		return () => clearInterval(interval);
	}, []);

	const currentShapeName = shapeNames[shapeIndex];
	const size = 65;
	
	// 現在の形状のエッジを取得
	const getEdges = () => {
		switch (currentShapeName) {
			case 'cube':
				return generateMeshCube(8, size);
			case 'sphere':
				return generateMeshSphere(12, 16, size);
			case 'torus':
				return generateMeshTorus(20, 12, size * 0.7, size * 0.3);
			case 'octahedron':
				return generateMeshOctahedron(6, size);
		}
	};
	
	const edges = getEdges();

	return (
		<div 
			className="relative flex items-center justify-center" 
			style={{ 
				width: '300px', 
				height: '300px',
				perspective: '600px'
			}}
		>
			{/* 背景のグロー */}
			<div 
				className="absolute rounded-full"
				style={{
					width: '400px',
					height: '400px',
					background: 'radial-gradient(circle, rgba(130, 100, 200, 0.5) 0%, rgba(80, 60, 160, 0.2) 40%, transparent 70%)',
					filter: 'blur(60px)',
					animation: 'pulse 3s ease-in-out infinite'
				}}
			/>

			{/* 3D形状コンテナ */}
			<div
				style={{
					width: '220px',
					height: '220px',
					position: 'relative',
					transformStyle: 'preserve-3d',
					animation: 'shapeRotate 12s linear infinite'
				}}
			>
				{/* メッシュエッジ */}
				{edges.map((edge, idx) => {
					const dx = edge.x2 - edge.x1;
					const dy = edge.y2 - edge.y1;
					const dz = edge.z2 - edge.z1;
					const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
					
					const angleXY = Math.atan2(dy, dx);
					const angleZ = Math.atan2(dz, Math.sqrt(dx * dx + dy * dy));
					
					return (
						<div
							key={`edge-${idx}`}
							style={{
								position: 'absolute',
								left: '50%',
								top: '50%',
								width: `${length}px`,
								height: '1px',
								background: 'rgba(220, 200, 255, 0.85)',
								boxShadow: '0 0 4px rgba(200, 180, 255, 0.8), 0 0 8px rgba(160, 140, 220, 0.4)',
								transformOrigin: '0 50%',
								transform: `translate3d(${edge.x1}px, ${edge.y1}px, ${edge.z1}px) rotateZ(${angleXY}rad) rotateY(${-angleZ}rad)`,
								transition: 'all 1s cubic-bezier(0.4, 0, 0.2, 1)',
							}}
						/>
					);
				})}
			</div>
		</div>
	);
};

export default function LoadingOverlay({ isVisible, message, progress }: LoadingOverlayProps) {
	if (!isVisible) return null;

	return (
		<div
			className="fixed inset-0 flex items-center justify-center backdrop-blur-xl"
			style={{
				zIndex: 99999,
				backgroundColor: 'rgba(5, 5, 15, 0.97)',
				position: 'fixed',
				top: 0,
				left: 0,
				right: 0,
				bottom: 0
			}}
		>
			<div className="relative flex flex-col items-center" style={{ width: '360px' }}>
				{/* Morphing Topology */}
				<div className="mb-8">
					<MorphingTopology />
				</div>

				{/* Text */}
				<h3 className="text-2xl font-bold text-white mb-2 text-center tracking-tight">{message}</h3>
				<p className="text-sm text-slate-300/80 mb-6">AI is analyzing your music. Please keep this tab open.</p>

				{/* Progress Bar */}
				{typeof progress === 'number' && (
					<div className="w-full mt-2 space-y-3">
						<div className="flex items-center justify-between text-xs text-slate-300/80 font-semibold tracking-wide">
							<div className="flex items-center gap-2">
								<span className="w-2 h-2 rounded-full bg-gradient-to-r from-indigo-400 to-cyan-300 animate-pulse" />
								<span className="uppercase tracking-[0.18em] text-[10px] text-slate-400">processing</span>
								<span className="text-[10px] text-slate-500">Do not close</span>
							</div>
							<span className="text-sm font-semibold text-indigo-100">{Math.round(progress)}%</span>
						</div>

						<div className="h-3 rounded-full bg-white/5 border border-white/10 overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.35)] relative">
							<div className="absolute inset-0 opacity-30 bg-gradient-to-r from-indigo-500/20 via-fuchsia-500/15 to-cyan-400/20 animate-pulse" />
							<div
								className="h-full rounded-full transition-all duration-300 ease-out relative overflow-hidden"
								style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #818cf8, #a78bfa, #22d3ee)' }}
							>
								<div
									className="absolute inset-0"
									style={{
										background: 'linear-gradient(110deg, transparent 0%, rgba(255,255,255,0.55) 50%, transparent 100%)',
										animation: 'shimmer 1.8s linear infinite'
									}}
								/>
							</div>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
