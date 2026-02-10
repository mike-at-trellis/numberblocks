import Phaser from 'phaser';
import { MAX_DISPLAY_HEIGHT } from '../data/numberblocks';

const BODY_W = 48;
const BODY_H = 60;

export class PlayerBlock extends Phaser.Physics.Arcade.Sprite {
    private currentNumber: number = 3;
    private wasAirborne: boolean = false;

    constructor(scene: Phaser.Scene, x: number, y: number) {
        super(scene, x, y, 'numberblock-3');

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setOrigin(0.5, 1);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setSize(BODY_W, BODY_H);
        // Center the physics body on the sprite
        body.setOffset((this.width - BODY_W) / 2, this.height - BODY_H);
        body.setBounceY(0.1);
        body.setCollideWorldBounds(true);

        // Scale down if texture is taller than MAX_DISPLAY_HEIGHT
        const frame = scene.textures.get('numberblock-3').get();
        if (frame.height > MAX_DISPLAY_HEIGHT) {
            const scale = MAX_DISPLAY_HEIGHT / frame.height;
            this.setScale(scale);
        }
    }

    setNumber(n: number): void {
        this.currentNumber = n;
        this.setTexture('numberblock-' + n);

        // Recalculate body offset for new sprite dimensions
        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setOffset((this.width - BODY_W) / 2, this.height - BODY_H);

        // Scale down if texture exceeds MAX_DISPLAY_HEIGHT
        const frame = this.scene.textures.get('numberblock-' + n).get();
        if (frame.height > MAX_DISPLAY_HEIGHT) {
            const scale = MAX_DISPLAY_HEIGHT / frame.height;
            this.setScale(scale);
        } else {
            this.setScale(1);
        }
    }

    getNumber(): number {
        return this.currentNumber;
    }

    playLandingSquish(): void {
        this.scene.tweens.add({
            targets: this,
            scaleX: (this.scaleX) * 1.2,
            scaleY: (this.scaleY) * 0.8,
            duration: 80,
            yoyo: true,
            ease: 'Quad.easeOut'
        });
    }

    update(): void {
        const body = this.body as Phaser.Physics.Arcade.Body;

        if (body.onFloor()) {
            if (this.wasAirborne) {
                this.playLandingSquish();
                this.wasAirborne = false;
            }
        } else {
            this.wasAirborne = true;
        }
    }
}
