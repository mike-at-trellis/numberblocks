var config = {
    type: Phaser.AUTO,
    width: 1024,
    height: 768,
    backgroundColor: '#87CEEB',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [GameScene]
};

var game = new Phaser.Game(config);
