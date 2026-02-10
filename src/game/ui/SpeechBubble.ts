import Phaser from 'phaser';

/**
 * Reusable speech bubble component.
 * Creates a rounded-rect bubble with tail, displays text, and auto-dismisses.
 * Added to the game scene (world coordinates) so it scrolls with the camera.
 */
export class SpeechBubble {
    private container: Phaser.GameObjects.Container;
    private scene: Phaser.Scene;
    private dismissTimer: Phaser.Time.TimerEvent | null = null;

    constructor(scene: Phaser.Scene, x: number, y: number, message: string, duration: number = 3000) {
        this.scene = scene;

        const padding = 10;
        const arrowHeight = 10;

        // Measure text first to size bubble
        const text = scene.add.text(0, 0, message, {
            fontFamily: 'Arial Black',
            fontSize: '18px',
            color: '#333333',
            align: 'center',
            wordWrap: { width: 160 },
        });
        text.setOrigin(0.5, 0.5);

        const bubbleW = Math.max(text.width + padding * 2, 60);
        const bubbleH = text.height + padding * 2;

        // Draw bubble shape
        const bubble = scene.add.graphics();

        // Shadow
        bubble.fillStyle(0x222222, 0.3);
        bubble.fillRoundedRect(3, 3, bubbleW, bubbleH, 10);

        // Bubble body
        bubble.fillStyle(0xffffff, 0.95);
        bubble.fillRoundedRect(0, 0, bubbleW, bubbleH, 10);
        bubble.lineStyle(2, 0x666666, 1);
        bubble.strokeRoundedRect(0, 0, bubbleW, bubbleH, 10);

        // Arrow pointer (tail pointing down)
        bubble.fillStyle(0xffffff, 0.95);
        bubble.fillTriangle(
            bubbleW / 2 - 8, bubbleH,
            bubbleW / 2 + 8, bubbleH,
            bubbleW / 2, bubbleH + arrowHeight
        );

        // Position text centered in bubble
        text.setPosition(bubbleW / 2, bubbleH / 2);

        // Container positioned so the arrow tip is at (x, y)
        this.container = scene.add.container(
            x - bubbleW / 2,
            y - bubbleH - arrowHeight,
            [bubble, text]
        );
        this.container.setDepth(50);

        // Fade-in tween
        this.container.setAlpha(0);
        scene.tweens.add({
            targets: this.container,
            alpha: 1,
            duration: 200,
            ease: 'Quad.easeOut',
        });

        // Auto-dismiss timer
        this.dismissTimer = scene.time.delayedCall(duration, () => {
            this.fadeOutAndDestroy();
        });
    }

    private fadeOutAndDestroy(): void {
        if (!this.container || !this.container.scene) return;

        this.scene.tweens.add({
            targets: this.container,
            alpha: 0,
            duration: 300,
            ease: 'Quad.easeIn',
            onComplete: () => {
                this.destroy();
            },
        });
    }

    setPosition(x: number, y: number): void {
        if (this.container && this.container.active) {
            this.container.setPosition(x, y);
        }
    }

    setVisible(visible: boolean): void {
        if (this.container && this.container.active) {
            this.container.setVisible(visible);
        }
    }

    destroy(): void {
        if (this.dismissTimer) {
            this.dismissTimer.destroy();
            this.dismissTimer = null;
        }
        if (this.container) {
            this.container.destroy(true);
        }
    }
}
