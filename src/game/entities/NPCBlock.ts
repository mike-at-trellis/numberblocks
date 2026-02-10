import Phaser from 'phaser';
import { MAX_DISPLAY_HEIGHT, getBlockAreaWidth } from '../data/numberblocks';
import { generateNumberBlockTexture, createNumberling } from '../rendering/NumberBlockRenderer';

export class NPCBlock extends Phaser.Physics.Arcade.Sprite {
    private npcNumber: number;
    private numberling: Phaser.GameObjects.Text;
    public baseScale: number = 1;
    public originalY: number;

    constructor(scene: Phaser.Scene, x: number, y: number, n: number) {
        const key = generateNumberBlockTexture(scene, n);
        super(scene, x, y, key);

        this.npcNumber = n;
        this.originalY = y;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setOrigin(0.5, 1);

        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setImmovable(true);
        body.setAllowGravity(false);
        const bodyW = getBlockAreaWidth(n);
        body.setSize(bodyW, 60);
        body.setOffset((this.width - bodyW) / 2, this.height - 60);

        // Scale down if texture height exceeds MAX_DISPLAY_HEIGHT
        const frame = scene.textures.get(key).get();
        let spriteDisplayH = frame.height;
        if (frame.height > MAX_DISPLAY_HEIGHT) {
            this.baseScale = MAX_DISPLAY_HEIGHT / frame.height;
            this.setScale(this.baseScale);
            spriteDisplayH = MAX_DISPLAY_HEIGHT;
        }

        // Floating numberling label
        this.numberling = createNumberling(scene, x, y, n, spriteDisplayH);

        // Make NPC clickable for jump-to-combine mechanic
        this.setInteractive({ useHandCursor: true });
    }

    getNumber(): number {
        return this.npcNumber;
    }

    getBaseScale(): number {
        return this.baseScale;
    }

    destroy(fromScene?: boolean): void {
        if (this.numberling) {
            if (this.scene?.tweens) {
                this.scene.tweens.killTweensOf(this.numberling);
            }
            this.numberling.destroy();
        }
        super.destroy(fromScene);
    }
}
