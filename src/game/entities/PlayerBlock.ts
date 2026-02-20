import Phaser from 'phaser';
import { MAX_DISPLAY_HEIGHT, getBlockAreaWidth } from '../data/numberblocks';
import { createNumberling } from '../rendering/NumberBlockRenderer';
import { SPRITE_ANIM_REGISTRY, hasSpriteAnims, SpriteAnimConfig } from '../data/spriteAnimations';

const BODY_H = 60;
const IDLE_FIRST_DELAY = 2000;  // ms before first idle animation plays
const IDLE_NEXT_DELAY = 3000;   // ms between subsequent idle animations

export class PlayerBlock extends Phaser.Physics.Arcade.Sprite {
    private currentNumber: number = 3;
    private wasAirborne: boolean = false;
    public baseScale: number = 1;
    private walkTween: Phaser.Tweens.Tween | null = null;
    private isWalking: boolean = false;
    private numberling: Phaser.GameObjects.Text;
    private spriteDisplayH: number;

    /** Non-null when currentNumber has sprite sheet animations */
    private spriteAnimConfig: SpriteAnimConfig | null = null;
    private animState: 'idle' | 'walk' | 'jump' | 'idle-anim' = 'idle';

    /** Idle animation cycling */
    private idleTimer: Phaser.Time.TimerEvent | null = null;
    private idleAnimIndex: number = 0;

    constructor(scene: Phaser.Scene, x: number, y: number) {
        super(scene, x, y, 'numberblock-3');

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setOrigin(0.5, 1);

        const body = this.body as Phaser.Physics.Arcade.Body;
        const bodyW = getBlockAreaWidth(3);
        body.setSize(bodyW, BODY_H);
        body.setOffset((this.width - bodyW) / 2, this.height - BODY_H);
        body.setBounceY(0.1);
        body.setCollideWorldBounds(true);

        const frame = scene.textures.get('numberblock-3').get();
        this.spriteDisplayH = frame.height;
        if (frame.height > MAX_DISPLAY_HEIGHT) {
            this.baseScale = MAX_DISPLAY_HEIGHT / frame.height;
            this.setScale(this.baseScale);
            this.spriteDisplayH = MAX_DISPLAY_HEIGHT;
        }

        this.numberling = createNumberling(scene, x, y, 3, this.spriteDisplayH);
        // Kill the default bob tween — we'll handle position manually in update()
        this.scene.tweens.killTweensOf(this.numberling);
    }

    setNumber(n: number): void {
        this.currentNumber = n;
        this.stopWalkAnimation();
        this.cancelIdleTimer();
        this.animState = 'idle';

        const body = this.body as Phaser.Physics.Arcade.Body;

        if (hasSpriteAnims(n)) {
            // --- Sprite sheet mode ---
            const config = SPRITE_ANIM_REGISTRY[n];
            this.spriteAnimConfig = config;

            // Switch to still image
            this.setTexture(config.stillKey);

            // Scale based on consistent frame dimensions from config
            const frameH = config.frameHeight;
            const frameW = config.frameWidth;
            this.baseScale = config.targetDisplayHeight / frameH;
            this.spriteDisplayH = config.contentHeight * this.baseScale;
            this.setScale(this.baseScale);

            // Adjust physics body for sprite dimensions
            const bodyW = config.bodyWidth / this.baseScale;
            const bodyH = config.bodyHeight / this.baseScale;
            body.setSize(bodyW, bodyH);
            body.setOffset((frameW - bodyW) / 2, frameH - bodyH);

            this.numberling.setVisible(true);
        } else {
            // --- Procedural texture mode ---
            this.spriteAnimConfig = null;
            this.setTexture('numberblock-' + n);
            this.anims.stop();

            const bodyW = getBlockAreaWidth(n);
            body.setSize(bodyW, BODY_H);
            body.setOffset((this.width - bodyW) / 2, this.height - BODY_H);

            const frame = this.scene.textures.get('numberblock-' + n).get();
            if (frame.height > MAX_DISPLAY_HEIGHT) {
                this.baseScale = MAX_DISPLAY_HEIGHT / frame.height;
                this.spriteDisplayH = MAX_DISPLAY_HEIGHT;
            } else {
                this.baseScale = 1;
                this.spriteDisplayH = frame.height;
            }
            this.setScale(this.baseScale);

            // Show numberling for procedural characters
            this.numberling.setVisible(true);
        }

        // Update numberling text
        this.numberling.setText(String(n));
    }

    getNumber(): number {
        return this.currentNumber;
    }

    playLandingSquish(): void {
        // Always tween to absolute values based on baseScale, then reset
        this.scene.tweens.add({
            targets: this,
            scaleX: this.baseScale * 1.2,
            scaleY: this.baseScale * 0.8,
            duration: 80,
            yoyo: true,
            ease: 'Quad.easeOut',
            onComplete: () => {
                this.setScale(this.baseScale);
            }
        });
    }

    private startWalkAnimation(): void {
        if (this.isWalking) return;
        this.isWalking = true;
        this.cancelIdleTimer();

        if (this.spriteAnimConfig) {
            this.animState = 'walk';
            this.play(this.spriteAnimConfig.walkRightAnim);
        } else {
            this.walkTween = this.scene.tweens.add({
                targets: this,
                angle: { from: -2, to: 2 },
                duration: 150,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        }
    }

    private stopWalkAnimation(): void {
        if (!this.isWalking) return;
        this.isWalking = false;

        if (this.spriteAnimConfig) {
            this.anims.stop();
            this.setTexture(this.spriteAnimConfig.stillKey);
            this.animState = 'idle';
        } else {
            if (this.walkTween) {
                this.walkTween.stop();
                this.walkTween = null;
            }
            this.setAngle(0);
        }
    }

    private playJumpAnimation(): void {
        if (!this.spriteAnimConfig) return;
        if (this.animState === 'jump') return;

        this.animState = 'jump';
        this.isWalking = false;
        this.cancelIdleTimer();
        this.anims.stop();
        this.play(this.spriteAnimConfig.jumpAnim);
    }

    /** Start the idle animation timer. After a delay, plays the next idle anim in sequence. */
    private startIdleTimer(): void {
        if (!this.spriteAnimConfig || this.spriteAnimConfig.idleAnims.length === 0) return;
        if (this.idleTimer) return; // already ticking

        this.idleTimer = this.scene.time.delayedCall(IDLE_FIRST_DELAY, () => {
            this.playNextIdleAnim();
        });
    }

    private cancelIdleTimer(): void {
        if (this.idleTimer) {
            this.idleTimer.destroy();
            this.idleTimer = null;
        }
    }

    private playNextIdleAnim(): void {
        if (!this.spriteAnimConfig || this.animState !== 'idle') return;

        const anims = this.spriteAnimConfig.idleAnims;
        if (anims.length === 0) return;

        const animKey = anims[this.idleAnimIndex % anims.length];
        this.idleAnimIndex++;
        this.animState = 'idle-anim';

        this.play(animKey);
        this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
            if (this.animState !== 'idle-anim') return; // interrupted
            // Return to static idle frame
            this.anims.stop();
            this.setTexture(this.spriteAnimConfig!.stillKey);
            this.animState = 'idle';
            // Schedule next idle animation
            this.idleTimer = this.scene.time.delayedCall(IDLE_NEXT_DELAY, () => {
                this.playNextIdleAnim();
            });
        });
    }

    update(): void {
        const body = this.body as Phaser.Physics.Arcade.Body;

        if (body.onFloor()) {
            if (this.wasAirborne) {
                this.playLandingSquish();
                this.wasAirborne = false;
            }
            if (Math.abs(body.velocity.x) > 10) {
                this.startWalkAnimation();
            } else if (this.isWalking) {
                this.stopWalkAnimation();
                this.startIdleTimer();
            } else if (this.animState === 'idle' && !this.idleTimer) {
                // Just became idle (e.g. after landing) — start timer
                this.startIdleTimer();
            }
        } else {
            this.wasAirborne = true;
            if (this.spriteAnimConfig) {
                this.playJumpAnimation();
            } else {
                this.stopWalkAnimation();
            }
        }

        // Numberling follows player with time-based bob
        this.numberling.setX(this.x);
        const bob = Math.sin(this.scene.time.now * 0.003) * 4;
        this.numberling.setY(this.y - this.spriteDisplayH - 12 + bob);
    }
}
