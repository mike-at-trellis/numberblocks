import Phaser from 'phaser';
import { StartScene } from './scenes/StartScene';
import { HubScene } from './scenes/HubScene';
import { GameScene } from './scenes/GameScene';
import { HUDScene } from './ui/HUDScene';
import { CutsceneScene } from './scenes/CutsceneScene';

const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: 1024,
    height: 768,
    backgroundColor: '#41C2E8',
    parent: 'game-container',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { x: 0, y: 800 },
            debug: false
        }
    },
    scene: [StartScene, HubScene, GameScene, HUDScene, CutsceneScene]
};

export function StartGame(parent: string): Phaser.Game {
    return new Phaser.Game({ ...config, parent });
}
