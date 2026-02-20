import Phaser from 'phaser';
import { NPCBlock } from '../entities/NPCBlock';
import { PlayerBlock } from '../entities/PlayerBlock';
import { PlayerStateMachine } from './PlayerStateMachine';
import { CHARACTER_DATA } from '../data/characters';
import { SpeechBubble } from '../ui/SpeechBubble';
import { SPRITE_ANIM_REGISTRY, hasSpriteAnims } from '../data/spriteAnimations';

interface NPCTrackingState {
    idleTween: Phaser.Tweens.Tween | null;
    greeted: boolean;
    bubble: SpeechBubble | null;
    originalY: number;
    /** Sprite idle animation cycling state */
    spriteIdleTimer: Phaser.Time.TimerEvent | null;
    spriteIdleIndex: number;
}

const GREETING_RANGE = 150;
const RESET_RANGE = 300;

/**
 * System that drives idle animations, greeting reactions, and speech bubbles
 * on NPCBlocks using data from CHARACTER_DATA.
 */
export class NPCPersonality {
    private scene: Phaser.Scene;
    private player: PlayerBlock;
    private stateMachine: PlayerStateMachine;
    private tracked: Map<NPCBlock, NPCTrackingState> = new Map();

    constructor(scene: Phaser.Scene, player: PlayerBlock, stateMachine: PlayerStateMachine) {
        this.scene = scene;
        this.player = player;
        this.stateMachine = stateMachine;
    }

    register(npc: NPCBlock): void {
        const state: NPCTrackingState = {
            idleTween: null,
            greeted: false,
            bubble: null,
            originalY: npc.originalY,
            spriteIdleTimer: null,
            spriteIdleIndex: 0,
        };
        this.tracked.set(npc, state);
        this.startIdleAnimation(npc);
    }

    unregister(npc: NPCBlock): void {
        const state = this.tracked.get(npc);
        if (!state) return;

        if (state.idleTween) {
            state.idleTween.stop();
            state.idleTween = null;
        }
        if (state.spriteIdleTimer) {
            state.spriteIdleTimer.destroy();
            state.spriteIdleTimer = null;
        }
        this.scene.tweens.killTweensOf(npc);

        if (state.bubble) {
            state.bubble.destroy();
            state.bubble = null;
        }

        this.tracked.delete(npc);
    }

    update(): void {
        for (const [npc, state] of this.tracked) {
            // Clean up destroyed/inactive NPCs
            if (!npc.active) {
                this.unregister(npc);
                continue;
            }

            const dist = Math.abs(this.player.x - npc.x);

            // Check greeting proximity
            if (dist <= GREETING_RANGE && !state.greeted && !this.stateMachine.isLocked) {
                state.greeted = true;
                this.playGreeting(npc, state);
            }

            // Reset greeting when player moves far away
            if (dist > RESET_RANGE && state.greeted) {
                state.greeted = false;
            }
        }
    }

    private playGreeting(npc: NPCBlock, state: NPCTrackingState): void {
        const charData = CHARACTER_DATA[npc.getNumber()];
        if (!charData) return;

        // Face the player
        npc.setFlipX(this.player.x < npc.x);

        // Bounce reaction
        this.scene.tweens.add({
            targets: npc,
            y: state.originalY - 15,
            duration: 150,
            yoyo: true,
            ease: 'Back.easeOut',
            onComplete: () => {
                // Snap back to original y
                npc.y = state.originalY;

                // Show speech bubble above NPC
                if (state.bubble) {
                    state.bubble.destroy();
                }

                // Position bubble above the NPC, above the numberling
                const bubbleY = state.originalY - (npc.displayHeight * npc.scaleY) - 60;
                state.bubble = new SpeechBubble(
                    this.scene,
                    npc.x,
                    bubbleY,
                    charData.greetingLine
                );
            },
        });
    }

    private startIdleAnimation(npc: NPCBlock): void {
        const state = this.tracked.get(npc);
        if (!state) return;

        // Use sprite idle animations if available
        if (hasSpriteAnims(npc.getNumber())) {
            this.startSpriteIdleCycle(npc, state);
            return;
        }

        const charData = CHARACTER_DATA[npc.getNumber()];
        if (!charData) return;

        // Guard against duplicate tweens
        if (state.idleTween) return;

        // Kill any existing tweens on this NPC first
        this.scene.tweens.killTweensOf(npc);

        const { idleAnimation, idleParams } = charData;
        const baseScale = npc.getBaseScale();

        switch (idleAnimation) {
            case 'bounce': {
                const height = idleParams.height ?? 6;
                state.idleTween = this.scene.tweens.add({
                    targets: npc,
                    y: state.originalY - height,
                    duration: idleParams.duration ?? 800,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Quad.easeInOut',
                });
                break;
            }
            case 'sway': {
                const angle = idleParams.angle ?? 5;
                state.idleTween = this.scene.tweens.add({
                    targets: npc,
                    angle: { from: -angle, to: angle },
                    duration: idleParams.duration ?? 600,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut',
                });
                break;
            }
            case 'juggle': {
                // Three-beat pattern: chain small bounces
                const height = idleParams.height ?? 5;
                const beatDuration = idleParams.duration ?? 400;
                const beats = idleParams.beats ?? 3;
                const tweenConfigs: Phaser.Types.Tweens.TweenBuilderConfig[] = [];
                for (let i = 0; i < beats; i++) {
                    tweenConfigs.push({
                        targets: npc,
                        y: state.originalY - height,
                        duration: beatDuration / 2,
                        yoyo: true,
                        ease: 'Quad.easeOut',
                    });
                }
                // Use chain with loop for infinite repeat
                const chain = this.scene.tweens.chain({
                    targets: npc,
                    tweens: tweenConfigs,
                    loop: -1,
                });
                // chain returns a TweenChain but we store it as a Tween reference
                // Both have .stop() method, so cast is safe enough
                state.idleTween = chain as unknown as Phaser.Tweens.Tween;
                break;
            }
            case 'pulse': {
                const scaleAmount = idleParams.scaleAmount ?? 0.06;
                state.idleTween = this.scene.tweens.add({
                    targets: npc,
                    scaleX: baseScale * (1 + scaleAmount),
                    scaleY: baseScale * (1 + scaleAmount),
                    duration: idleParams.duration ?? 1200,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut',
                });
                break;
            }
            case 'rhythm': {
                const height = idleParams.height ?? 4;
                state.idleTween = this.scene.tweens.add({
                    targets: npc,
                    y: state.originalY - height,
                    duration: idleParams.duration ?? 500,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut',
                });
                break;
            }
            case 'tilt': {
                const angle = idleParams.angle ?? 4;
                state.idleTween = this.scene.tweens.add({
                    targets: npc,
                    angle: { from: -angle, to: angle },
                    duration: idleParams.duration ?? 1500,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut',
                });
                break;
            }
            case 'shimmer': {
                const alphaMin = idleParams.alphaMin ?? 0.82;
                state.idleTween = this.scene.tweens.add({
                    targets: npc,
                    alpha: { from: alphaMin, to: 1 },
                    duration: idleParams.duration ?? 700,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut',
                });
                break;
            }
            case 'flex': {
                const widthAmount = idleParams.widthAmount ?? 0.05;
                state.idleTween = this.scene.tweens.add({
                    targets: npc,
                    scaleX: baseScale * (1 + widthAmount),
                    duration: idleParams.duration ?? 1000,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut',
                });
                break;
            }
            case 'shake': {
                // Mostly still, then at shakeAt ms, play a quick x-oscillation (sneeze)
                const shakeAt = idleParams.shakeAt ?? 1500;
                const amount = idleParams.amount ?? 2;
                const duration = idleParams.duration ?? 2000;
                const originalX = npc.x;

                // Use a repeating delayed call to trigger the shake
                const timer = this.scene.time.addEvent({
                    delay: duration,
                    loop: true,
                    callback: () => {
                        if (!npc.active) {
                            timer.destroy();
                            return;
                        }
                        this.scene.time.delayedCall(shakeAt, () => {
                            if (!npc.active) return;
                            this.scene.tweens.add({
                                targets: npc,
                                x: { from: npc.x - amount, to: npc.x + amount },
                                duration: 50,
                                yoyo: true,
                                repeat: 3,
                                onComplete: () => {
                                    if (npc.active) npc.x = originalX;
                                },
                            });
                        });
                    },
                });
                // Store a dummy tween reference; use the timer for cleanup
                // We create a no-op tween just to have something stoppable
                state.idleTween = this.scene.tweens.add({
                    targets: npc,
                    alpha: 1,
                    duration: duration,
                    repeat: -1,
                });
                break;
            }
            case 'countdown': {
                const swayAngle = idleParams.swayAngle ?? 3;
                state.idleTween = this.scene.tweens.add({
                    targets: npc,
                    angle: { from: -swayAngle, to: swayAngle },
                    duration: idleParams.duration ?? 1400,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut',
                });
                break;
            }
        }
    }

    private startSpriteIdleCycle(npc: NPCBlock, state: NPCTrackingState): void {
        const config = SPRITE_ANIM_REGISTRY[npc.getNumber()];
        if (!config || config.idleAnims.length === 0) return;

        const playNext = () => {
            if (!npc.active) return;

            const animKey = config.idleAnims[state.spriteIdleIndex % config.idleAnims.length];
            state.spriteIdleIndex++;

            npc.play(animKey);
            npc.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
                if (!npc.active) return;
                // Return to still texture
                npc.anims.stop();
                npc.setTexture(config.stillKey);
                // Schedule next idle animation
                state.spriteIdleTimer = this.scene.time.delayedCall(3000, playNext);
            });
        };

        // Initial delay before first idle animation
        state.spriteIdleTimer = this.scene.time.delayedCall(2000, playNext);
    }

    destroy(): void {
        for (const [npc, state] of this.tracked) {
            if (state.idleTween) {
                state.idleTween.stop();
            }
            if (state.spriteIdleTimer) {
                state.spriteIdleTimer.destroy();
            }
            if (npc.active) {
                this.scene.tweens.killTweensOf(npc);
            }
            if (state.bubble) {
                state.bubble.destroy();
            }
        }
        this.tracked.clear();
    }
}
