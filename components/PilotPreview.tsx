
import React, { useRef, useEffect } from 'react';
import { VehicleType } from '../types';

interface PilotPreviewProps {
    type: VehicleType;
    size?: number;
    className?: string;
}

const PilotPreview: React.FC<PilotPreviewProps> = ({ type, size = 60, className = "" }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, size, size);
        ctx.save();
        ctx.translate(size / 2, size / 2);
        
        const scale = size / 50; 
        ctx.scale(scale, scale);
        
        // Point Upwards (-PI/2) for menu presentation
        ctx.rotate(-Math.PI / 2);

        const TAU = Math.PI * 2;

        if (type === VehicleType.SPEEDSTER) {
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); 
            ctx.moveTo(12, 0); 
            ctx.lineTo(-8, 10); 
            ctx.lineTo(-4, 0); 
            ctx.lineTo(-8, -10); 
            ctx.closePath(); 
            ctx.fill();
            
            ctx.fillStyle = '#06b6d4'; 
            ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill();
            
            ctx.fillStyle = '#ef4444'; 
            ctx.fillRect(-9, -3, 3, 6);
        } else if (type === VehicleType.MECH) {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(-12, -12, 24, 24);
            
            ctx.fillStyle = '#475569';
            ctx.fillRect(-12, -8, 24, 4);
            ctx.fillRect(-12, 4, 24, 4);
            
            ctx.fillStyle = '#06b6d4'; 
            ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill();
        } else {
            // TANK
            ctx.fillStyle = '#374151';
            ctx.beginPath();
            ctx.arc(0, 0, 12, 0, TAU);
            ctx.fill();
            
            ctx.fillStyle = '#6b7280';
            ctx.fillRect(0, -3, 18, 6);
            
            ctx.fillStyle = '#9ca3af';
            ctx.beginPath();
            ctx.arc(0, 0, 7, 0, TAU);
            ctx.fill();
        }
        ctx.restore();
    }, [type, size]);

    return <canvas ref={canvasRef} width={size} height={size} className={className} />;
};

export default PilotPreview;
