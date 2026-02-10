import Phaser from 'phaser';
import { LevelData } from '../data/levels';
import { LEVEL_STORY } from '../data/story';
import { CHARACTER_DATA } from '../data/characters';
import { EventBus } from '../EventBus';
import { PlayerBlock } from '../entities/PlayerBlock';
import { NPCBlock } from '../entities/NPCBlock';
import { ConditionalPlatform } from '../entities/ConditionalPlatform';
import { CelebrationSystem } from '../systems/CelebrationSystem';
import { PlayerStateMachine } from '../systems/PlayerStateMachine';
import { SpeechBubble } from '../ui/SpeechBubble';
import { AudioManager } from './AudioManager';
import { SaveManager } from './SaveManager';

/**
 * Coordinates gate state, star collection, and level completion.
 * Listens to EventBus events from NumberGate and ConditionalPlatform entities.
 */
export class PuzzleManager {
    private scene: Phaser.Scene;
    private player: PlayerBlock;
    private levelData: LevelData;
    private celebration: CelebrationSystem;
    private stateMachine: PlayerStateMachine;
    private npcGroup: Phaser.Physics.Arcade.Group;
    private conditionalPlatforms: ConditionalPlatform[];
    private audio: AudioManager;

    private gatesSolved: Set<number> = new Set();
    public starsCollected: number = 0;
    private starSprites: Phaser.GameObjects.Sprite[] = [];
    private levelCompleted: boolean = false;

    private onGateSolved: (data: { gateIndex: number }) => void;
    private onGateRejected: (data: { gate: any; requiredNumber: number }) => void;

    constructor(
        scene: Phaser.Scene,
        player: PlayerBlock,
        levelData: LevelData,
        celebration: CelebrationSystem,
        stateMachine: PlayerStateMachine,
        npcGroup: Phaser.Physics.Arcade.Group,
        conditionalPlatforms: ConditionalPlatform[],
        _completedLevels: number[],
        audio: AudioManager
    ) {
        this.scene = scene;
        this.player = player;
        this.levelData = levelData;
        this.celebration = celebration;
        this.stateMachine = stateMachine;
        this.npcGroup = npcGroup;
        this.conditionalPlatforms = conditionalPlatforms;
        this.audio = audio;

        // Generate star texture
        this.generateStarTexture();

        // Listen to gate events
        this.onGateSolved = (data: { gateIndex: number }) => {
            this.handleGateSolved(data.gateIndex);
        };

        this.onGateRejected = (data: { gate: any; requiredNumber: number }) => {
            this.handleGateRejected(data.gate, data.requiredNumber);
        };

        EventBus.on('gate-solved', this.onGateSolved);
        EventBus.on('gate-rejected', this.onGateRejected);

        // Spawn bonus stars (always present, not gate-locked)
        for (const bs of this.levelData.bonusStars ?? []) {
            this.spawnStar(bs.x, bs.y);
        }
    }

    private generateStarTexture(): void {
        if (this.scene.textures.exists('collectible-star')) return;

        const gfx = this.scene.add.graphics();
        gfx.fillStyle(0xffdd44, 1);

        // 5-point star, 32x32
        const cx = 16;
        const cy = 16;
        const outerR = 15;
        const innerR = 7;
        const points: { x: number; y: number }[] = [];

        for (let i = 0; i < 10; i++) {
            const angle = (i * Math.PI) / 5 - Math.PI / 2;
            const r = i % 2 === 0 ? outerR : innerR;
            points.push({
                x: cx + r * Math.cos(angle),
                y: cy + r * Math.sin(angle),
            });
        }

        gfx.beginPath();
        gfx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            gfx.lineTo(points[i].x, points[i].y);
        }
        gfx.closePath();
        gfx.fillPath();

        // Outline
        gfx.lineStyle(1, 0xccaa22, 1);
        gfx.beginPath();
        gfx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            gfx.lineTo(points[i].x, points[i].y);
        }
        gfx.closePath();
        gfx.strokePath();

        gfx.generateTexture('collectible-star', 32, 32);
        gfx.destroy();
    }

    private handleGateSolved(gateIndex: number): void {
        if (this.gatesSolved.has(gateIndex)) return;
        this.gatesSolved.add(gateIndex);

        // Play gate open SFX
        this.audio.playGateOpen();

        // Spawn star for this gate if one is defined
        const starDef = this.levelData.stars.find(s => s.gateIndex === gateIndex);
        if (starDef) {
            this.spawnStar(starDef.x, starDef.y);
        }
    }

    private spawnStar(x: number, y: number): void {
        const star = this.scene.add.sprite(x, y, 'collectible-star');
        star.setDepth(15);

        // Gentle float tween
        this.scene.tweens.add({
            targets: star,
            y: y - 8,
            duration: 800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
        });

        // Slow rotation
        this.scene.tweens.add({
            targets: star,
            angle: 360,
            duration: 4000,
            repeat: -1,
            ease: 'Linear',
        });

        // Scale-in entrance
        star.setScale(0);
        this.scene.tweens.add({
            targets: star,
            scaleX: 1,
            scaleY: 1,
            duration: 300,
            ease: 'Back.easeOut',
        });

        this.starSprites.push(star);

        // Overlap for collection
        this.scene.physics.add.existing(star, false);
        const starBody = star.body as Phaser.Physics.Arcade.Body;
        starBody.setAllowGravity(false);
        starBody.setImmovable(true);

        this.scene.physics.add.overlap(this.player, star, () => {
            this.collectStar(star);
        });
    }

    private collectStar(star: Phaser.GameObjects.Sprite): void {
        if (!star.active) return;

        // Disable physics body immediately to prevent multiple overlaps
        const body = star.body as Phaser.Physics.Arcade.Body;
        if (body) body.enable = false;

        this.starsCollected++;
        this.audio.playStarCollect();
        this.scene.tweens.killTweensOf(star);

        // Collection animation: scale up + fade out
        this.scene.tweens.add({
            targets: star,
            scaleX: 1.5,
            scaleY: 1.5,
            alpha: 0,
            y: star.y - 30,
            duration: 300,
            ease: 'Quad.easeOut',
            onComplete: () => {
                star.destroy();
            },
        });

        EventBus.emit('star-collected', { total: this.starsCollected });
    }

    private handleGateRejected(gate: any, requiredNumber: number): void {
        // Play rejection buzzer sound
        this.audio.playReject();

        // Find nearest NPC to the gate (within 300px)
        const npcs = this.npcGroup.getChildren() as NPCBlock[];
        let closest: NPCBlock | null = null;
        let closestDist = 300;

        for (const npc of npcs) {
            if (!npc.active) continue;
            const dist = Math.abs(npc.x - gate.x);
            if (dist < closestDist) {
                closest = npc;
                closestDist = dist;
            }
        }

        if (closest) {
            // Show hint via NPC
            const charData = CHARACTER_DATA[closest.getNumber()];
            const hintMsg = charData
                ? charData.hintTemplate.replace('{n}', String(requiredNumber))
                : `You need to be a ${requiredNumber}!`;

            const bubbleY = closest.y - (closest.displayHeight * closest.scaleY) - 20;
            new SpeechBubble(this.scene, closest.x, bubbleY, hintMsg, 2500);
        } else {
            // Show hint on the gate itself
            new SpeechBubble(this.scene, gate.x, gate.y - 140, `Need a ${requiredNumber}!`, 2500);
        }
    }

    /**
     * Called from GameScene update. Checks conditional platforms and goal.
     */
    checkGoalReached(playerX: number): void {
        if (this.levelCompleted) return;

        // Check if player is standing on any active conditional platform
        for (const cp of this.conditionalPlatforms) {
            if (cp.solved || !cp.active) continue;
            if (cp.alpha < 0.9) continue; // not solidified (ghostly = 0.35, solid = 1.0)

            const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
            const cpBody = cp.body as Phaser.Physics.Arcade.StaticBody;

            // Player standing on platform: player bottom near platform top
            if (
                playerBody.onFloor() &&
                Math.abs(playerBody.bottom - cpBody.y) < 15 &&
                Math.abs(this.player.x - cp.x) < cp.width / 2
            ) {
                cp.markSolved();
            }
        }

        // Check goal
        const allGatesSolved = this.gatesSolved.size >= this.levelData.gates.length;
        if (playerX >= this.levelData.goal.x && allGatesSolved) {
            this.triggerLevelComplete();
        }
    }

    private triggerLevelComplete(): void {
        this.levelCompleted = true;

        // Lock player
        this.stateMachine.transition('CELEBRATING');

        // Persist progress via SaveManager
        const updatedSave = SaveManager.completeLevel(this.levelData.id, this.starsCollected);

        const levelStory = LEVEL_STORY.find(l => l.id === this.levelData.id);
        const revealNumber = levelStory?.revealCharacter;

        EventBus.emit('level-complete', {
            levelId: this.levelData.id,
            stars: this.starsCollected,
        });

        // Play celebration audio
        this.audio.playCelebration();

        // Store updated save for scene transitions
        (this as any)._updatedSave = updatedSave;

        // Play celebration
        this.celebration.playCelebration(
            {
                npcs: this.npcGroup.getChildren() as NPCBlock[],
                player: this.player,
                revealNumber,
                revealX: this.player.x + 150,
                revealY: this.levelData.groundY,
            },
            () => {
                // After celebration, transition to outro cutscene
                this.transitionToOutro(levelStory);
            }
        );
    }

    private transitionToOutro(levelStory: any): void {
        if (!this.scene) return;

        const updatedSave: import('./SaveManager').SaveData = (this as any)._updatedSave ?? SaveManager.load();
        const newCompleted = updatedSave.completedLevels;

        const hubData = {
            completedLevels: newCompleted,
            justCompleted: this.levelData.id,
            starsByLevel: updatedSave.starsByLevel,
            allComplete: updatedSave.allComplete,
        };

        const outroPanels = levelStory?.outroPanels ?? [];

        if (outroPanels.length > 0) {
            this.scene.cameras.main.fadeOut(300, 0, 0, 0);
            this.scene.cameras.main.once(
                Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
                () => {
                    this.scene.scene.stop('HUDScene');
                    this.scene.scene.start('CutsceneScene', {
                        panels: outroPanels,
                        nextScene: 'HubScene',
                        nextSceneData: hubData,
                    });
                }
            );
        } else {
            // No outro panels -- go directly to hub
            this.scene.cameras.main.fadeOut(300, 0, 0, 0);
            this.scene.cameras.main.once(
                Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
                () => {
                    this.scene.scene.stop('HUDScene');
                    this.scene.scene.start('HubScene', hubData);
                }
            );
        }
    }

    destroy(): void {
        EventBus.off('gate-solved', this.onGateSolved);
        EventBus.off('gate-rejected', this.onGateRejected);

        for (const star of this.starSprites) {
            if (star.active) {
                this.scene.tweens.killTweensOf(star);
                star.destroy();
            }
        }
        this.starSprites = [];
    }
}
