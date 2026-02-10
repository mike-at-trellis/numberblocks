import Phaser from 'phaser';
import { generateAllTextures, createNumberBlockSprite } from '../rendering/NumberBlockRenderer';
import { LEVEL_STORY, TOWER_COLORS } from '../data/story';
import { RAINBOW_COLORS } from '../data/numberblocks';
import { SaveManager } from '../managers/SaveManager';
import { AudioManager } from '../managers/AudioManager';

interface HubData {
    completedLevels: number[];
    justCompleted?: number;
    starsByLevel?: Record<number, number>;
    allComplete?: boolean;
}

/**
 * Level select hub scene with a growing Numberland Rocket.
 * Completed levels add sections to the rocket. Level nodes allow navigation.
 */
export class HubScene extends Phaser.Scene {
    private audioManager: AudioManager | null = null;

    constructor() {
        super({ key: 'HubScene' });
    }

    create(data: HubData): void {
        const completedLevels = data?.completedLevels ?? [];
        const justCompleted = data?.justCompleted;
        const starsByLevel = data?.starsByLevel ?? {};
        const allComplete = data?.allComplete ?? false;
        const saveData = { completedLevels, starsByLevel, allComplete };

        this.cameras.main.fadeIn(400);
        this.cameras.main.setBackgroundColor('#41C2E8');

        this.audioManager = new AudioManager(this);
        this.audioManager.startHubMusic();

        generateAllTextures(this);

        const screenW = this.scale.width;
        const cx = screenW / 2;

        // ─── Ground ──────────────────────────────────────────────
        this.add.rectangle(cx, 690, screenW, 160, 0x55aa55);
        this.add.rectangle(cx, 610, screenW, 3, 0x449944).setDepth(0);

        // ─── Small twinkling stars in the sky ────────────────────
        for (let i = 0; i < 25; i++) {
            const sx = Phaser.Math.Between(20, screenW - 20);
            const sy = Phaser.Math.Between(60, 300);
            const star = this.add.circle(sx, sy, Phaser.Math.Between(1, 2), 0xffffff, 0.6);
            star.setDepth(0);
            this.tweens.add({
                targets: star,
                alpha: { from: 0.3, to: 0.8 },
                duration: Phaser.Math.Between(800, 2000),
                yoyo: true,
                repeat: -1,
                delay: Phaser.Math.Between(0, 1500),
                ease: 'Sine.easeInOut',
            });
        }

        // ─── Rocket geometry ─────────────────────────────────────
        const rocketX = 580;
        const baseY = 600;
        const sectionH = 82;
        const noseH = 75;
        const widths = [180, 164, 148, 132];
        const noseBaseW = widths[3];
        const numCompleted = Math.min(completedLevels.length, 5);

        // Section center Y positions (for level nodes)
        const sectionCenterY: number[] = [];
        for (let i = 0; i < 4; i++) {
            sectionCenterY.push(baseY - i * sectionH - sectionH / 2);
        }
        sectionCenterY.push(baseY - 4 * sectionH - noseH / 2);

        // ─── Launch pad ──────────────────────────────────────────
        const padW = widths[0] + 60;
        this.add.rectangle(rocketX, baseY + 8, padW, 16, 0x888888).setDepth(1);
        this.add.rectangle(rocketX, baseY + 2, padW - 10, 4, 0xaaaaaa).setDepth(1);
        // Pad legs
        this.add.rectangle(rocketX - padW / 2 + 10, baseY + 14, 8, 12, 0x666666).setDepth(0);
        this.add.rectangle(rocketX + padW / 2 - 10, baseY + 14, 8, 12, 0x666666).setDepth(0);

        // ─── Ghost silhouette (uncompleted sections) ─────────────
        const ghostGfx = this.add.graphics();
        ghostGfx.setDepth(1);

        for (let i = numCompleted; i < 4; i++) {
            const top = baseY - (i + 1) * sectionH;
            const w = widths[i];
            // Faint filled body
            ghostGfx.fillStyle(0xcccccc, 0.15);
            ghostGfx.fillRect(rocketX - w / 2, top, w, sectionH);
            // Dashed outline
            ghostGfx.lineStyle(2, 0xaaaaaa, 0.3);
            ghostGfx.strokeRect(rocketX - w / 2, top, w, sectionH);
            // Ghost porthole
            const portY = top + sectionH / 2;
            ghostGfx.lineStyle(2, 0xaaaaaa, 0.25);
            ghostGfx.strokeCircle(rocketX, portY, 18);
        }

        // Ghost nose cone
        if (numCompleted < 5) {
            const noseBottom = baseY - 4 * sectionH;
            ghostGfx.fillStyle(0xcccccc, 0.15);
            ghostGfx.fillTriangle(
                rocketX, noseBottom - noseH,
                rocketX - noseBaseW / 2, noseBottom,
                rocketX + noseBaseW / 2, noseBottom
            );
            ghostGfx.lineStyle(2, 0xaaaaaa, 0.3);
            ghostGfx.strokeTriangle(
                rocketX, noseBottom - noseH,
                rocketX - noseBaseW / 2, noseBottom,
                rocketX + noseBaseW / 2, noseBottom
            );
        }

        // Ghost fins
        if (numCompleted === 0) {
            ghostGfx.fillStyle(0xcccccc, 0.15);
            ghostGfx.fillTriangle(
                rocketX - widths[0] / 2, baseY,
                rocketX - widths[0] / 2 - 40, baseY,
                rocketX - widths[0] / 2, baseY - sectionH * 0.6
            );
            ghostGfx.fillTriangle(
                rocketX + widths[0] / 2, baseY,
                rocketX + widths[0] / 2 + 40, baseY,
                rocketX + widths[0] / 2, baseY - sectionH * 0.6
            );
        }

        // ─── Filled rocket sections (completed floors) ───────────
        const rocketGfx = this.add.graphics();
        rocketGfx.setDepth(2);
        const rocketObjects: Phaser.GameObjects.GameObject[] = [rocketGfx];

        for (let i = 0; i < numCompleted && i < 4; i++) {
            const top = baseY - (i + 1) * sectionH;
            const w = widths[i];
            const color = TOWER_COLORS[i] ?? 0xcccccc;
            const isNew = justCompleted != null && completedLevels[i] === justCompleted;

            // Main body fill
            if (i === 2) {
                // Rainbow stripes for floor 3 (Seven's floor)
                const stripeH = sectionH / RAINBOW_COLORS.length;
                for (let s = 0; s < RAINBOW_COLORS.length; s++) {
                    rocketGfx.fillStyle(RAINBOW_COLORS[s], 1);
                    rocketGfx.fillRect(
                        rocketX - w / 2, top + s * stripeH,
                        w, stripeH + 1 // +1 to avoid sub-pixel gaps
                    );
                }
            } else {
                rocketGfx.fillStyle(color, 1);
                rocketGfx.fillRect(rocketX - w / 2, top, w, sectionH);
            }

            // Block grid pattern (gives it a "built from blocks" look)
            const blockSize = 20;
            rocketGfx.lineStyle(1, 0x000000, 0.12);
            for (let gx = rocketX - w / 2 + blockSize; gx < rocketX + w / 2; gx += blockSize) {
                rocketGfx.lineBetween(gx, top, gx, top + sectionH);
            }
            for (let gy = top + blockSize; gy < top + sectionH; gy += blockSize) {
                rocketGfx.lineBetween(rocketX - w / 2, gy, rocketX + w / 2, gy);
            }

            // Darker side panels (3D-ish depth)
            const panelColor = i === 2 ? 0x333333 : color;
            const darkerColor = Phaser.Display.Color.IntegerToColor(panelColor).darken(30).color;
            rocketGfx.fillStyle(darkerColor, 0.7);
            rocketGfx.fillRect(rocketX - w / 2, top, 10, sectionH);
            rocketGfx.fillRect(rocketX + w / 2 - 10, top, 10, sectionH);

            // Metallic stripe at the top of each section
            rocketGfx.fillStyle(0xdddddd, 0.6);
            rocketGfx.fillRect(rocketX - w / 2, top, w, 5);
            rocketGfx.fillStyle(0x999999, 0.4);
            rocketGfx.fillRect(rocketX - w / 2, top + 5, w, 2);

            // Bottom rim
            rocketGfx.fillStyle(0x999999, 0.3);
            rocketGfx.fillRect(rocketX - w / 2, top + sectionH - 3, w, 3);

            // Small rivets along the sides
            rocketGfx.fillStyle(0xbbbbbb, 0.8);
            for (let ry = top + 15; ry < top + sectionH - 10; ry += 20) {
                rocketGfx.fillCircle(rocketX - w / 2 + 5, ry, 2);
                rocketGfx.fillCircle(rocketX + w / 2 - 5, ry, 2);
            }

            // Porthole
            const portY = top + sectionH / 2 + 4;
            const portR = 20;
            // Outer ring
            rocketGfx.fillStyle(0x888888, 1);
            rocketGfx.fillCircle(rocketX, portY, portR + 3);
            // Dark backing
            rocketGfx.fillStyle(0x112244, 1);
            rocketGfx.fillCircle(rocketX, portY, portR);
            // Glass gradient (blue)
            rocketGfx.fillStyle(0x3377bb, 0.9);
            rocketGfx.fillCircle(rocketX, portY, portR - 3);
            rocketGfx.fillStyle(0x66aaee, 0.7);
            rocketGfx.fillCircle(rocketX - 3, portY - 3, portR / 2);
            // Highlight glint
            rocketGfx.fillStyle(0xffffff, 0.5);
            rocketGfx.fillCircle(rocketX - 6, portY - 6, 4);

            // Number inside porthole
            const numText = this.add.text(rocketX + 1, portY + 1, String(i + 1), {
                fontFamily: 'Arial Black',
                fontSize: '22px',
                color: '#ffffff',
                stroke: '#112244',
                strokeThickness: 3,
            }).setOrigin(0.5).setDepth(4);

            if (isNew) {
                numText.setAlpha(0);
                this.tweens.add({
                    targets: numText,
                    alpha: 1,
                    duration: 400,
                    delay: 500,
                    ease: 'Quad.easeIn',
                });
            }
        }

        // ─── Nose cone (floor 5) ─────────────────────────────────
        if (numCompleted >= 5) {
            const noseBottom = baseY - 4 * sectionH;
            const tipY = noseBottom - noseH;
            const color = TOWER_COLORS[4] ?? 0xffffff;

            // Main cone shape
            rocketGfx.fillStyle(color, 1);
            rocketGfx.fillTriangle(
                rocketX, tipY,
                rocketX - noseBaseW / 2, noseBottom,
                rocketX + noseBaseW / 2, noseBottom
            );

            // Outline for visibility (especially white)
            rocketGfx.lineStyle(2, 0x888888, 0.8);
            rocketGfx.strokeTriangle(
                rocketX, tipY,
                rocketX - noseBaseW / 2, noseBottom,
                rocketX + noseBaseW / 2, noseBottom
            );

            // Red tip
            rocketGfx.fillStyle(0xff3333, 1);
            rocketGfx.fillTriangle(
                rocketX, tipY,
                rocketX - 15, tipY + 22,
                rocketX + 15, tipY + 22
            );

            // Stripe across nose base
            rocketGfx.fillStyle(0xdddddd, 0.5);
            rocketGfx.fillRect(rocketX - noseBaseW / 2, noseBottom - 5, noseBaseW, 5);

            // Number "5" on the nose
            this.add.text(rocketX, noseBottom - noseH / 2 + 10, '5', {
                fontFamily: 'Arial Black',
                fontSize: '20px',
                color: '#333333',
                stroke: '#ffffff',
                strokeThickness: 3,
            }).setOrigin(0.5).setDepth(4);
        }

        // ─── Fins ────────────────────────────────────────────────
        const finGfx = this.add.graphics();
        finGfx.setDepth(1);
        const finColor = numCompleted > 0 ? TOWER_COLORS[0] : 0xcccccc;
        const finAlpha = numCompleted > 0 ? 0.9 : 0.2;
        const finW = 45;
        const finTop = baseY - sectionH * 0.65;

        // Left fin
        finGfx.fillStyle(finColor, finAlpha);
        finGfx.fillTriangle(
            rocketX - widths[0] / 2, baseY,
            rocketX - widths[0] / 2 - finW, baseY,
            rocketX - widths[0] / 2, finTop
        );
        // Fin stripe
        if (numCompleted > 0) {
            const darkerFin = Phaser.Display.Color.IntegerToColor(finColor).darken(25).color;
            finGfx.fillStyle(darkerFin, 0.6);
            finGfx.fillTriangle(
                rocketX - widths[0] / 2, baseY,
                rocketX - widths[0] / 2 - finW / 2, baseY,
                rocketX - widths[0] / 2, finTop + 15
            );
        }

        // Right fin (mirror)
        finGfx.fillStyle(finColor, finAlpha);
        finGfx.fillTriangle(
            rocketX + widths[0] / 2, baseY,
            rocketX + widths[0] / 2 + finW, baseY,
            rocketX + widths[0] / 2, finTop
        );
        if (numCompleted > 0) {
            const darkerFin = Phaser.Display.Color.IntegerToColor(finColor).darken(25).color;
            finGfx.fillStyle(darkerFin, 0.6);
            finGfx.fillTriangle(
                rocketX + widths[0] / 2, baseY,
                rocketX + widths[0] / 2 + finW / 2, baseY,
                rocketX + widths[0] / 2, finTop + 15
            );
        }

        // ─── New section animation ───────────────────────────────
        if (justCompleted != null) {
            const newIdx = completedLevels.indexOf(justCompleted);
            if (newIdx >= 0 && newIdx < 5) {
                // Flash effect on the new section
                const flashY = newIdx < 4
                    ? baseY - (newIdx + 1) * sectionH
                    : baseY - 4 * sectionH - noseH;
                const flashH = newIdx < 4 ? sectionH : noseH;
                const flashW = newIdx < 4 ? widths[newIdx] : noseBaseW;

                const flash = this.add.rectangle(
                    rocketX, flashY + flashH / 2, flashW, flashH, 0xffffff, 0.8
                );
                flash.setDepth(10);
                this.tweens.add({
                    targets: flash,
                    alpha: 0,
                    duration: 600,
                    ease: 'Quad.easeOut',
                    onComplete: () => flash.destroy(),
                });
            }
        }

        // ─── Level select nodes (left side) ──────────────────────
        const nodeBaseX = 150;

        for (let i = 0; i < LEVEL_STORY.length; i++) {
            const level = LEVEL_STORY[i];
            const nodeY = sectionCenterY[i];
            const nodeX = nodeBaseX;
            const isCompleted = completedLevels.includes(level.id);
            const isUnlocked = !isCompleted && SaveManager.isLevelUnlocked(level.id, saveData);

            // Dotted line connecting node to rocket section
            const lineGfx = this.add.graphics();
            lineGfx.lineStyle(2, 0x666666, 0.4);
            const lineStartX = nodeX + 32;
            const lineEndX = rocketX - (widths[Math.min(i, 3)] ?? 132) / 2 - 10;
            for (let dx = lineStartX; dx < lineEndX; dx += 10) {
                lineGfx.lineBetween(dx, nodeY, dx + 5, nodeY);
            }
            lineGfx.setDepth(0);

            if (isCompleted) {
                const nodeColor = allComplete ? 0xffcc44 : 0x44aa44;
                const circle = this.add.circle(nodeX, nodeY, 28, nodeColor);
                circle.setDepth(4);
                circle.setInteractive({ useHandCursor: true });

                const check = this.add.graphics();
                check.lineStyle(4, 0xffffff, 1);
                check.lineBetween(nodeX - 10, nodeY, nodeX - 2, nodeY + 10);
                check.lineBetween(nodeX - 2, nodeY + 10, nodeX + 12, nodeY - 8);
                check.setDepth(5);

                const levelStars = starsByLevel[level.id] ?? 0;
                if (levelStars > 0) {
                    this.add.text(nodeX, nodeY + 34, `\u2605 ${levelStars}`, {
                        fontFamily: 'Arial',
                        fontSize: '15px',
                        color: '#ffdd44',
                        stroke: '#333333',
                        strokeThickness: 2,
                    }).setOrigin(0.5).setDepth(5);
                }

                circle.on('pointerdown', () => {
                    this.cameras.main.fadeOut(300, 0, 0, 0);
                    this.cameras.main.once(
                        Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
                        () => {
                            this.scene.start('CutsceneScene', {
                                panels: level.introPanels,
                                nextScene: 'GameScene',
                                nextSceneData: { levelId: level.id, completedLevels },
                            });
                        }
                    );
                });
            } else if (isUnlocked) {
                const circle = this.add.circle(nodeX, nodeY, 28, 0xffdd44);
                circle.setDepth(4);
                circle.setInteractive({ useHandCursor: true });

                this.tweens.add({
                    targets: circle,
                    scaleX: 1.15,
                    scaleY: 1.15,
                    duration: 600,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut',
                });

                const playIcon = this.add.graphics();
                playIcon.fillStyle(0xffffff, 1);
                playIcon.fillTriangle(
                    nodeX - 6, nodeY - 10,
                    nodeX - 6, nodeY + 10,
                    nodeX + 10, nodeY
                );
                playIcon.setDepth(5);

                circle.on('pointerdown', () => {
                    this.cameras.main.fadeOut(300, 0, 0, 0);
                    this.cameras.main.once(
                        Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
                        () => {
                            this.scene.start('CutsceneScene', {
                                panels: level.introPanels,
                                nextScene: 'GameScene',
                                nextSceneData: { levelId: level.id, completedLevels },
                            });
                        }
                    );
                });
            } else {
                const circle = this.add.circle(nodeX, nodeY, 28, 0x999999);
                circle.setDepth(4);

                const lock = this.add.graphics();
                lock.fillStyle(0x666666, 1);
                lock.fillRect(nodeX - 8, nodeY - 2, 16, 14);
                lock.lineStyle(3, 0x666666, 1);
                lock.beginPath();
                lock.arc(nodeX, nodeY - 4, 8, Math.PI, 0, false);
                lock.strokePath();
                lock.setDepth(5);
            }

            // Level title below node
            this.add.text(nodeX, nodeY + 48, level.title, {
                fontFamily: 'Arial',
                fontSize: '12px',
                color: '#333333',
                align: 'center',
            }).setOrigin(0.5, 0).setDepth(3);
        }

        // ─── Decorative Numberblocks (right of rocket) ───────────
        const revealedCharacters: number[] = [];
        const revealedSprites: Phaser.GameObjects.Sprite[] = [];
        for (const levelId of completedLevels) {
            const story = LEVEL_STORY.find(l => l.id === levelId);
            if (story) revealedCharacters.push(story.revealCharacter);
        }

        for (let i = 0; i < revealedCharacters.length; i++) {
            const n = revealedCharacters[i];
            const decorX = rocketX + widths[0] / 2 + 80 + i * 50;
            const decorY = baseY + 40;
            const sprite = createNumberBlockSprite(this, decorX, decorY, n);
            sprite.setDepth(2);
            const maxH = 55;
            if (sprite.displayHeight > maxH) {
                const ratio = maxH / sprite.displayHeight;
                sprite.setScale(sprite.scaleX * ratio, sprite.scaleY * ratio);
            }
            const numLabel = (sprite as any).numberling as Phaser.GameObjects.Text | undefined;
            if (numLabel) {
                this.tweens.killTweensOf(numLabel);
                const actualHeight = sprite.displayHeight;
                const labelY = decorY - actualHeight - 6;
                numLabel.setOrigin(0.5, 1);
                numLabel.setPosition(decorX, labelY);
                numLabel.setFontSize('13px');
                numLabel.setDepth(sprite.depth + 1);
                this.tweens.add({
                    targets: numLabel,
                    y: labelY - 4,
                    duration: 1200,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut',
                });
            }
            revealedSprites.push(sprite);
        }

        // ─── Rocket-complete celebration ─────────────────────────
        if (allComplete && justCompleted === 5) {
            this.time.delayedCall(800, () => {
                // Exhaust flames
                this.spawnExhaustFlame(rocketX, baseY + 10);

                // Rocket shake
                this.tweens.add({
                    targets: rocketObjects,
                    x: { from: -2, to: 2 },
                    duration: 50,
                    yoyo: true,
                    repeat: 20,
                    ease: 'Sine.easeInOut',
                });

                // Confetti burst
                this.playConfettiBurst(cx, 300);

                // Banner
                const banner = this.add.text(cx / 2, 150, 'Blast Off!', {
                    fontFamily: 'Arial Black',
                    fontSize: '48px',
                    color: '#ffdd44',
                    stroke: '#663300',
                    strokeThickness: 6,
                }).setOrigin(0.5).setDepth(100);
                banner.setScale(0);
                this.tweens.add({
                    targets: banner,
                    scaleX: { from: 0, to: 1.2 },
                    scaleY: { from: 0, to: 1.2 },
                    duration: 400,
                    ease: 'Back.easeOut',
                    onComplete: () => {
                        this.tweens.add({
                            targets: banner,
                            scaleX: 1,
                            scaleY: 1,
                            duration: 200,
                            ease: 'Quad.easeOut',
                        });
                    },
                });

                // Characters bounce
                for (let i = 0; i < revealedSprites.length; i++) {
                    const s = revealedSprites[i];
                    this.tweens.add({
                        targets: s,
                        y: s.y - 20,
                        duration: 300,
                        yoyo: true,
                        delay: i * 150,
                        ease: 'Back.easeOut',
                    });
                }

                this.time.delayedCall(4000, () => {
                    const freePlay = this.add.text(cx / 2, 210, 'Free Play!', {
                        fontFamily: 'Arial Black',
                        fontSize: '28px',
                        color: '#ffffff',
                        stroke: '#333333',
                        strokeThickness: 4,
                    }).setOrigin(0.5).setDepth(100);
                    freePlay.setAlpha(0);
                    this.tweens.add({
                        targets: freePlay,
                        alpha: 1,
                        duration: 500,
                        ease: 'Quad.easeIn',
                    });
                });
            });
        } else if (allComplete) {
            this.add.text(200, 80, 'Free Play!', {
                fontFamily: 'Arial Black',
                fontSize: '24px',
                color: '#ffdd44',
                stroke: '#663300',
                strokeThickness: 4,
            }).setOrigin(0.5).setDepth(10);

            // Idle exhaust
            this.spawnExhaustFlame(rocketX, baseY + 10);
        }

        // ─── Home button ─────────────────────────────────────────
        this.generateHomeIcon();
        const homeBtn = this.add.image(40, 40, 'icon-home');
        homeBtn.setDisplaySize(50, 50);
        homeBtn.setInteractive({ useHandCursor: true });
        homeBtn.setDepth(10);
        homeBtn.on('pointerdown', () => {
            this.cameras.main.fadeOut(300, 0, 0, 0);
            this.cameras.main.once(
                Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
                () => this.scene.start('StartScene')
            );
        });

        // ─── Title ───────────────────────────────────────────────
        this.add.text(cx, 30, 'Numberland Rocket', {
            fontFamily: 'Arial Black',
            fontSize: '36px',
            color: '#ffffff',
            stroke: '#333333',
            strokeThickness: 5,
        }).setOrigin(0.5, 0).setDepth(10);
    }

    /** Animated exhaust flame under the rocket */
    private spawnExhaustFlame(x: number, y: number): void {
        if (!this.textures.exists('flame-particle')) {
            const gfx = this.add.graphics();
            gfx.fillStyle(0xffffff, 1);
            gfx.fillCircle(6, 6, 6);
            gfx.generateTexture('flame-particle', 12, 12);
            gfx.destroy();
        }

        const emitter = this.add.particles(0, 0, 'flame-particle', {
            x,
            y,
            speed: { min: 40, max: 120 },
            angle: { min: 80, max: 100 },
            scale: { start: 1.2, end: 0.2 },
            alpha: { start: 0.9, end: 0 },
            lifespan: { min: 400, max: 800 },
            tint: [0xff4400, 0xff8800, 0xffcc00, 0xffee66],
            frequency: 30,
            blendMode: 'ADD',
        });
        emitter.setDepth(0);
    }

    private playConfettiBurst(x: number, y: number): void {
        if (!this.textures.exists('hub-confetti')) {
            const gfx = this.add.graphics();
            gfx.fillStyle(0xffffff, 1);
            gfx.fillRect(0, 0, 8, 12);
            gfx.generateTexture('hub-confetti', 8, 12);
            gfx.destroy();
        }

        const emitter = this.add.particles(0, 0, 'hub-confetti', {
            speed: { min: 100, max: 350 },
            angle: { min: 220, max: 320 },
            gravityY: 250,
            rotate: { min: 0, max: 360 },
            scale: { start: 1, end: 0.3 },
            alpha: { start: 1, end: 0.6 },
            lifespan: 2500,
            tint: [0xff0000, 0xff8800, 0xffdd00, 0x00aa00, 0x0055ff, 0x8800cc, 0xff44aa],
            emitting: false,
        });
        emitter.setDepth(200);
        emitter.explode(80, x, y);
    }

    private generateHomeIcon(): void {
        if (this.textures.exists('icon-home')) return;

        const gfx = this.add.graphics();
        gfx.fillStyle(0xffffff, 1);
        gfx.fillTriangle(20, 4, 4, 20, 36, 20);
        gfx.fillRect(8, 20, 24, 16);
        gfx.fillStyle(0x333333, 1);
        gfx.fillRect(16, 24, 8, 12);

        gfx.generateTexture('icon-home', 40, 40);
        gfx.destroy();
    }
}
