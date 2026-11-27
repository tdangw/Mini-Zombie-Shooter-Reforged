
import { Game } from '../Game';
import { CONFIG } from '../../constants';

export type QuestDifficulty = 1 | 2 | 3;
export type QuestCategory = 'Story' | 'Daily' | 'NPC' | 'LevelUp' | 'ZoneUnlock';

export interface Quest {
    id: string;
    title: string;
    description: string;
    difficulty: QuestDifficulty;
    category: QuestCategory;
    type: 'kill' | 'collect' | 'reach_zone';
    targetId?: string; // variant for kill, item_id for collect
    targetAmount: number;
    currentAmount: number;
    reward: {
        gold?: number;
        exp?: number;
        zp?: number;
        item?: string;
    };
    completed: boolean;
}

export class QuestSystem {
    game: Game;
    activeQuests: Quest[] = [];
    completedQuests: string[] = [];
    
    constructor(game: Game) {
        this.game = game;
        this.initStory();
    }
    
    initStory() {
        // Chapter 1: The Outbreak
        this.addQuest({
            id: 'story_1',
            title: 'Containment Breach',
            description: 'Eliminate 5 Walkers in the Home Zone or Zone 1.',
            difficulty: 1,
            category: 'Story',
            type: 'kill',
            targetId: 'walker',
            targetAmount: 5,
            currentAmount: 0,
            reward: { gold: 200, exp: 100 },
            completed: false
        });
        
        // Add a daily for flavor
        this.addQuest({
            id: 'daily_1',
            title: 'Crowd Control',
            description: 'Kill 20 Zombies of any kind.',
            difficulty: 1,
            category: 'Daily',
            type: 'kill',
            targetId: 'any',
            targetAmount: 20,
            currentAmount: 0,
            reward: { gold: 500 },
            completed: false
        });
    }

    addQuest(quest: Quest) {
        if (!this.completedQuests.includes(quest.id)) {
            this.activeQuests.push(quest);
        }
    }

    onKill(variant: string) {
        let updated = false;
        this.activeQuests.forEach(q => {
            if (!q.completed && q.type === 'kill' && (q.targetId === variant || q.targetId === 'any')) {
                q.currentAmount++;
                updated = true;
                this.checkCompletion(q);
            }
        });
        if (updated) this.game.showFloatingText("Quest Update", this.game.player.x, this.game.player.y - 60, '#facc15');
    }

    onCollect(itemId: string) {
        this.activeQuests.forEach(q => {
            if (!q.completed && q.type === 'collect' && q.targetId === itemId) {
                q.currentAmount++;
                this.checkCompletion(q);
            }
        });
    }

    onZoneEnter(zoneId: number) {
         this.activeQuests.forEach(q => {
            if (!q.completed && q.type === 'reach_zone' && q.targetAmount === zoneId) {
                q.currentAmount = zoneId; // Just mark as done
                this.checkCompletion(q);
            }
        });
    }

    checkCompletion(q: Quest) {
        if (q.currentAmount >= q.targetAmount) {
            q.completed = true;
            this.completeQuest(q);
        }
    }

    completeQuest(q: Quest) {
        this.completedQuests.push(q.id);
        
        // Give Rewards
        if (q.reward.gold) this.game.player.currency += q.reward.gold;
        if (q.reward.exp) this.game.player.gainExp(q.reward.exp);
        if (q.reward.zp) this.game.player.addZp(q.reward.zp);
        
        // Items
        if (q.reward.item) {
            // Placeholder logic for item reward
        }
        
        this.game.showFloatingText(`QUEST COMPLETE: ${q.title}`, this.game.player.x, this.game.player.y - 80, '#fbbf24');
        this.game.spawnSparks(this.game.player.x, this.game.player.y, 30, '#fbbf24');
        
        // Trigger Next Story Step
        this.progressStory(q.id);
        
        // Remove from active list immediately to hide it
        this.activeQuests = this.activeQuests.filter(quest => quest.id !== q.id);
    }
    
    progressStory(prevId: string) {
        if (prevId === 'story_1') {
            this.addQuest({
                id: 'story_2',
                title: 'Heavy Metal',
                description: 'Defeat 2 Tank Zombies in Zone 2.',
                difficulty: 2,
                category: 'Story',
                type: 'kill',
                targetId: 'tank',
                targetAmount: 2,
                currentAmount: 0,
                reward: { gold: 500, zp: 50 },
                completed: false
            });
             this.game.showFloatingText("NEW MISSION RECEIVED", this.game.player.x, this.game.player.y - 100, '#fff');
        } else if (prevId === 'story_2') {
            this.addQuest({
                id: 'story_3',
                title: 'The Source',
                description: 'Defeat the Mutant Spider Boss in Zone 2.',
                difficulty: 3,
                category: 'Story',
                type: 'kill',
                targetId: 'mutant',
                targetAmount: 1,
                currentAmount: 0,
                reward: { gold: 2000, zp: 500, item: 'box_lucky' },
                completed: false
            });
             this.game.showFloatingText("BOSS MISSION RECEIVED", this.game.player.x, this.game.player.y - 100, '#ef4444');
        }
    }
    
    getMainQuest(): Quest | null {
        // Prioritize Story > ZoneUnlock > Daily
        return this.activeQuests.find(q => q.category === 'Story') 
            || this.activeQuests.find(q => q.category === 'ZoneUnlock')
            || this.activeQuests.find(q => q.category === 'Daily')
            || null;
    }
}
