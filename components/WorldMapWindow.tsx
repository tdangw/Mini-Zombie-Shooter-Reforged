
import React, { useRef, useEffect } from 'react';
import { GameStats } from '../types';
import DraggableWindow from './DraggableWindow';
import { WorldMapData } from '../game/data/WorldMapData';

interface Props {
    stats: GameStats;
    teleportMode?: boolean;
    onTravel?: (zoneId: number) => void;
    onClose: () => void;
}

const WorldMapWindow: React.FC<Props> = ({ stats, teleportMode = false, onTravel, onClose }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const width = 800;
    const height = 600;
    const initialX = Math.max(0, window.innerWidth / 2 - width / 2);
    const initialY = Math.max(0, window.innerHeight / 2 - height / 2);

    const clickNodesRef = useRef<{ id: number, x: number, y: number, r: number, unlocked: boolean }[]>([]);

    useEffect(() => {
        if (!canvasRef.current) return;
        const ctx = canvasRef.current.getContext('2d');
        if (!ctx) return;

        // --- RENDER CONFIG ---
        const scale = 35; // Pixels per grid unit
        const centerX = width / 2;
        const centerY = height / 2;

        // 1. Draw Space Background
        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, width, height);
        
        // Random Stars
        const rng = (seed: number) => {
            var t = seed += 0x6D2B79F5;
            t = Math.imul(t ^ t >>> 15, t | 1);
            t ^= t + Math.imul(t ^ t >>> 7, t | 61);
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        }
        
        ctx.fillStyle = '#fff';
        for(let i=0; i<150; i++) {
            const rx = rng(i * 123) * width;
            const ry = rng(i * 456) * height;
            const size = rng(i * 789) * 1.5;
            const alpha = 0.2 + rng(i) * 0.6;
            ctx.globalAlpha = alpha;
            ctx.beginPath(); ctx.arc(rx, ry, size, 0, Math.PI*2); ctx.fill();
        }
        ctx.globalAlpha = 1.0;

        // 2. Draw Connections (Lines)
        const nodes = WorldMapData.getNodes();
        const nodeValues = Object.values(nodes);
        clickNodesRef.current = [];

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)'; // Faint Slate
        ctx.lineWidth = 2;
        
        nodeValues.forEach(node => {
            const x = centerX + node.x * scale;
            const y = centerY + node.y * scale;
            
            if (node.connections) {
                node.connections.forEach(connId => {
                    // Only draw if connection exists and ID > current (to avoid double draw)
                    if (connId > node.id) {
                        const target = nodes[connId];
                        if (target) {
                            const tx = centerX + target.x * scale;
                            const ty = centerY + target.y * scale;
                            
                            // Check visibility (simplified: if either is unlocked or neighbor of unlocked)
                            const isRevealed = (node.id <= stats.maxWaveReached + 2) || (target.id <= stats.maxWaveReached + 2);
                            
                            if (isRevealed) {
                                ctx.beginPath();
                                ctx.moveTo(x, y);
                                ctx.lineTo(tx, ty);
                                ctx.stroke();
                            }
                        }
                    }
                });
            }
        });

        // 3. Draw Nodes (Planets/Stars)
        nodeValues.forEach(node => {
            const x = centerX + node.x * scale;
            const y = centerY + node.y * scale;
            
            const isUnlocked = node.id <= stats.maxWaveReached + 1;
            const isCurrent = stats.wave === node.id;
            const isReached = stats.maxWaveReached >= node.id;
            const isVisible = node.id <= stats.maxWaveReached + 3 || node.id === 0;

            if (!isVisible && !node.locked) return; // Hide far nodes unless special locked ones

            clickNodesRef.current.push({ id: node.id, x, y, r: 12, unlocked: isReached });

            // Node Style
            let fill = '#475569';
            let stroke = '#1e293b';
            let radius = 6;
            
            if (node.id === 0) { fill = '#10b981'; radius = 10; }
            else if (node.type === 'boss') { fill = '#ef4444'; radius = 9; }
            else if (node.biome === 'forest') fill = '#22c55e';
            else if (node.biome === 'snow') fill = '#38bdf8';
            else if (node.biome === 'industrial') fill = '#94a3b8';
            else if (node.biome === 'volcano') fill = '#f97316';
            else if (node.biome === 'swamp') fill = '#8b5cf6';
            
            if (!isUnlocked && !node.locked) {
                fill = '#1e293b'; // Hidden/Locked look
                radius = 4;
            }

            // Outer Glow for Current
            if (isCurrent) {
                ctx.save();
                ctx.shadowColor = fill;
                ctx.shadowBlur = 15;
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(x, y, radius + 4, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
            }

            // Main Dot
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fillStyle = fill;
            ctx.fill();
            
            // Icon / Label
            if (node.boss && isUnlocked) {
                ctx.fillStyle = '#fff';
                ctx.font = '10px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText("☠", x, y + 1);
            }
            
            // Name label on hover-ish (always on for now if unlocked)
            if (isCurrent || (isUnlocked && radius > 5)) {
                ctx.fillStyle = isCurrent ? '#fff' : '#94a3b8';
                ctx.font = isCurrent ? 'bold 10px monospace' : '9px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(node.id === 0 ? "HOME" : `Z-${node.id}`, x, y + radius + 12);
            }
        });

    }, [stats]);

    const handleCanvasClick = (e: React.MouseEvent) => {
        if (!teleportMode || !onTravel) return;
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        
        // Find closest node
        let clicked = null;
        for (const node of clickNodesRef.current) {
            const dist = Math.hypot(cx - node.x, cy - node.y);
            if (dist < 20) { // Hitbox size
                clicked = node;
                break;
            }
        }
        
        if (clicked && clicked.unlocked && clicked.id !== stats.wave) {
            onTravel(clicked.id);
        }
    };

    return (
        <DraggableWindow 
            title={teleportMode ? "WARP COORDINATES" : "Galactic Chart"}
            onClose={onClose} 
            width={`${width}px`} 
            height={`${height + 40}px`}
            initialPos={{ x: initialX, y: initialY }}
            className={teleportMode ? "border-yellow-500 shadow-yellow-900/50" : ""}
        >
            <div className="bg-slate-950 flex items-center justify-center overflow-hidden relative group">
                <canvas 
                    ref={canvasRef} 
                    width={width} 
                    height={height} 
                    onClick={handleCanvasClick}
                    className={teleportMode ? "cursor-pointer" : "cursor-default"}
                />
                
                {/* Legend Overlay */}
                <div className="absolute top-2 left-2 bg-black/60 p-2 rounded text-[9px] text-slate-300 border border-slate-700 pointer-events-none backdrop-blur-sm">
                    <div className="flex items-center gap-2 mb-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div> Safe Haven</div>
                    <div className="flex items-center gap-2 mb-1"><div className="w-2 h-2 rounded-full bg-green-500"></div> Forest Sector</div>
                    <div className="flex items-center gap-2 mb-1"><div className="w-2 h-2 rounded-full bg-sky-400"></div> Ice Sector</div>
                    <div className="flex items-center gap-2 mb-1"><div className="w-2 h-2 rounded-full bg-slate-400"></div> Ind. Sector</div>
                    <div className="flex items-center gap-2 mb-1"><div className="w-2 h-2 rounded-full bg-orange-500"></div> Magma Sector</div>
                    <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-red-500 border border-white"></div> BOSS THREAT</div>
                </div>
            </div>
            
            <div className={`bg-slate-900 border-t border-slate-800 p-2 text-center text-xs ${teleportMode ? 'text-yellow-400 font-bold animate-pulse' : 'text-slate-500'}`}>
                {teleportMode ? "SELECT A DESTINATION TO WARP" : `Current Location: ${stats.wave === 0 ? "Safe Haven" : `Sector ${stats.wave}`}`}
            </div>
        </DraggableWindow>
    );
};

export default WorldMapWindow;
