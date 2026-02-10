import Phaser from 'phaser';
import { MAX_DISPLAY_HEIGHT, getBlockAreaWidth } from '../data/numberblocks';
import { createNumberling } from '../rendering/NumberBlockRenderer';

const BODY_H = 60;

export class PlayerBlock extends Phaser.Physics.Arcade.Sprite {
    private currentNumber: number = 3;
    private wasAirborne: boolean = false;
    public baseScale: number = 1;
    private walkTween: Phaser.Tweens.Tween | null = null;
    private isWalking: boolean = false;
    private numberling: Phaser.GameObjects.Text;
    private spriteDisplayH: number;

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
        this.setTexture('numberblock-' + n);

        const body = this.body as Phaser.Physics.Arcade.Body;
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
        this.walkTween = this.scene.tweens.add({
            targets: this,
            angle: { from: -2, to: 2 },
            duration: 150,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    private stopWalkAnimation(): void {
        if (!this.isWalking) return;
        this.isWalking = false;
        if (this.walkTween) {
            this.walkTween.stop();
            this.walkTween = null;
        }
        this.setAngle(0);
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
            } else {
                this.stopWalkAnimation();
            }
        } else {
            this.wasAirborne = true;
            this.stopWalkAnimation();
        }

        // Numberling follows player with time-based bob
        this.numberling.setX(this.x);
        const bob = Math.sin(this.scene.time.now * 0.003) * 4;
        this.numberling.setY(this.y - this.spriteDisplayH - 12 + bob);
    }
}
