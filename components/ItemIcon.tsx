
import React, { useEffect, useRef } from 'react';
import { ItemData, ItemCategory, ItemRarity } from '../types';
import { ItemManager } from '../game/systems/ItemManager';
import { ItemRenderer } from '../game/renderers/ItemRenderer';

interface ItemIconProps {
    item: ItemData;
    className?: string;
    size?: string;
}

const ItemIcon: React.FC<ItemIconProps> = ({ item, className = "", size = "w-8 h-8" }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const { upgradeLevel, starLevel, rarity } = item;
    const isBroken = item.currentDurability !== undefined && item.currentDurability <= 0;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Vẽ hình dáng vật phẩm lên Canvas icon
        // Sử dụng kích thước 40px trong khung 64x64 để có khoảng đệm
        ctx.clearRect(0, 0, 64, 64);
        ItemRenderer.render(ctx, item, 32, 32, 40);
    }, [item]);
    
    const rarityColor = ItemManager.getRarityColor(rarity || ItemRarity.COMMON);
    const isEquipment = item.category === ItemCategory.EQUIPMENT;

    return (
        <div className={`relative flex items-center justify-center ${size} ${className}`}>
            {/* 1. Nền hào quang theo độ hiếm */}
            {isEquipment && rarity !== ItemRarity.COMMON && !isBroken && (
                <div 
                    className="absolute inset-0 rounded-md opacity-20 pointer-events-none"
                    style={{ backgroundColor: rarityColor }}
                ></div>
            )}

            {/* 2. Hình dáng vật phẩm (Vẽ bằng Canvas) */}
            <canvas 
                ref={canvasRef} 
                width={64} 
                height={64} 
                className="w-full h-full pointer-events-none drop-shadow-md"
            />

            {/* 3. Các Layer Logic UI (Hiển thị trên cùng) */}
            
            {/* Cảnh báo hỏng hóc */}
            {isBroken && (
                <div className="absolute inset-0 flex items-center justify-center z-40 pointer-events-none bg-black/20 rounded-md">
                    <span className="text-red-500 font-black text-xl drop-shadow-[0_2px_2px_rgba(0,0,0,1)]">✕</span>
                </div>
            )}

            {/* Cấp độ sao (Nâng cao lên 1px so với -bottom-4, đảm bảo trên cùng) */}
            {starLevel && starLevel > 0 && (
                <div className="absolute -bottom-[15px] w-full flex justify-center z-[100] pointer-events-none">
                    <div className="flex bg-black/60 rounded px-1 -space-x-0.5 shadow-sm border border-yellow-900/50">
                        {Array.from({ length: starLevel }).map((_, i) => (
                            <span key={i} className="text-[8px] text-yellow-400">★</span>
                        ))}
                    </div>
                </div>
            )}
            
            {/* Cấp độ cường hóa (Dùng font-medium theo yêu cầu) */}
            {upgradeLevel !== undefined && upgradeLevel > 0 && (
                <div className={`
                    absolute -top-4 -right-2 text-[9px] font-medium px-1.5 rounded-md leading-none z-[100] border border-black/30 shadow-md min-w-[16px] text-center
                    ${upgradeLevel >= 16 ? 'bg-yellow-400 text-black shadow-[0_0_5px_#facc15]' : 
                      upgradeLevel >= 10 ? 'bg-orange-500 text-white' : 'bg-yellow-600 text-white'}
                `}>
                    +{upgradeLevel}
                </div>
            )}
        </div>
    );
};

export default ItemIcon;
