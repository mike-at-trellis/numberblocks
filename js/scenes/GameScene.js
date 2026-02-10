var GameScene = new Phaser.Class({
    Extends: Phaser.Scene,

    initialize: function GameScene() {
        Phaser.Scene.call(this, { key: 'GameScene' });
    },

    create: function () {
        // Background
        this.cameras.main.setBackgroundColor('#87CEEB');

        // Title
        this.add.text(512, 30, 'Numberblocks!', {
            fontFamily: 'Arial Black, Arial, sans-serif',
            fontSize: '36px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5, 0);

        // Ground
        var ground = this.add.graphics();
        ground.fillStyle(0x55aa55, 1);
        ground.fillRect(0, 650, 1024, 118);

        // Render Numberblocks 1–10 across the screen
        var startX = 70;
        var spacing = 95;
        var groundY = 648;

        for (var n = 1; n <= 10; n++) {
            var x = startX + (n - 1) * spacing;
            NumberBlock.create(this, x, groundY, n);

            // Label below
            this.add.text(x, 680, '' + n, {
                fontFamily: 'Arial, sans-serif',
                fontSize: '20px',
                color: '#ffffff',
                fontStyle: 'bold'
            }).setOrigin(0.5, 0);
        }
    }
});
