
import React, { useState, useRef, useEffect } from 'react';

interface DraggableWindowProps {
    title: string;
    onClose: () => void;
    children: React.ReactNode;
    width?: string;
    height?: string;
    initialPos?: { x: number, y: number };
    className?: string;
}

const DraggableWindow: React.FC<DraggableWindowProps> = ({ 
    title, 
    onClose, 
    children, 
    width = "500px", 
    height = "auto",
    initialPos = { x: 100, y: 100 },
    className = ""
}) => {
    const windowRef = useRef<HTMLDivElement>(null);
    const isDragging = useRef(false);
    const dragOffset = useRef({ x: 0, y: 0 });
    const posRef = useRef(initialPos);

    useEffect(() => {
        if (windowRef.current) {
            // Using Left/Top instead of Transform to avoid creating a new stacking context
            // which breaks fixed positioning for child elements like Context Menus or Tooltips
            windowRef.current.style.left = `${posRef.current.x}px`;
            windowRef.current.style.top = `${posRef.current.y}px`;
        }
    }, []);

    const handleMouseDown = (e: React.MouseEvent) => {
        if (windowRef.current) {
            isDragging.current = true;
            dragOffset.current = {
                x: e.clientX - posRef.current.x,
                y: e.clientY - posRef.current.y
            };
        }
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isDragging.current && windowRef.current) {
                const newX = e.clientX - dragOffset.current.x;
                const newY = e.clientY - dragOffset.current.y;
                posRef.current = { x: newX, y: newY };
                
                windowRef.current.style.left = `${newX}px`;
                windowRef.current.style.top = `${newY}px`;
            }
        };

        const handleMouseUp = () => {
            isDragging.current = false;
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, []);

    return (
        <div className="fixed inset-0 z-40 pointer-events-none">
            <div 
                ref={windowRef}
                style={{ width, height }}
                className={`absolute pointer-events-auto bg-[#0f172a] border-2 border-slate-600 rounded-xl shadow-[0_0_50px_rgba(0,0,0,0.8)] flex flex-col overflow-hidden ${className}`}
            >
                {/* Header (Draggable Handle) */}
                <div 
                    onMouseDown={handleMouseDown}
                    className="bg-slate-900 p-3 border-b border-slate-700 flex justify-between items-center shrink-0 cursor-move active:cursor-grabbing select-none"
                >
                    <h2 className="text-lg font-bold text-teal-400 uppercase tracking-widest pl-2">{title}</h2>
                    <button 
                        onClick={onClose} 
                        onMouseDown={(e) => e.stopPropagation()} 
                        className="text-slate-500 hover:text-white font-bold px-3 py-1 hover:bg-slate-800 rounded transition"
                    >
                        ✕
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-hidden flex flex-col relative">
                    {children}
                </div>
            </div>
        </div>
    );
};

export default DraggableWindow;
