var NumberBlock = {
    // Colors matching the show
    COLORS: {
        1:  0xff0000, // red
        2:  0xff8800, // orange
        3:  0xffdd00, // yellow
        4:  0x00aa00, // green
        5:  0x0055ff, // blue
        6:  0x8800cc, // purple
        7:  0xff66aa, // pink
        8:  0x8b4513, // brown
        9:  0x000088, // dark blue
        10: 0xffffff  // white
    },

    BLOCK_SIZE: 40,
    BLOCK_GAP: 2,

    // Returns { cols, rows } for a given number
    getLayout: function (n) {
        if (n === 4) return { cols: 2, rows: 2 };
        if (n === 9) return { cols: 3, rows: 3 };
        // Default: single column stack
        return { cols: 1, rows: n };
    },

    // Draw a Numberblock at (x, y) — x,y is the bottom-center
    // Returns the Phaser container with all graphics
    create: function (scene, x, y, number) {
        var color = this.COLORS[number] || 0xcccccc;
        var layout = this.getLayout(number);
        var size = this.BLOCK_SIZE;
        var gap = this.BLOCK_GAP;
        var cell = size + gap;

        var totalW = layout.cols * cell - gap;
        var totalH = layout.rows * cell - gap;

        var container = scene.add.container(x, y);

        // Draw unit blocks from bottom-left, row by row
        var blocksDrawn = 0;
        for (var row = 0; row < layout.rows; row++) {
            for (var col = 0; col < layout.cols; col++) {
                if (blocksDrawn >= number) break;

                var bx = col * cell - totalW / 2;
                var by = -row * cell - size; // negative = up

                var g = scene.add.graphics();

                // Block fill
                g.fillStyle(color, 1);
                g.fillRoundedRect(bx, by, size, size, 4);

                // Subtle border
                g.lineStyle(2, 0x000000, 0.3);
                g.strokeRoundedRect(bx, by, size, size, 4);

                container.add(g);
                blocksDrawn++;
            }
        }

        // Face on the top block — find its center
        var topRow = layout.rows - 1;
        var topCol;
        if (layout.cols === 1) {
            topCol = 0;
        } else {
            // Center of top row
            var blocksInTopRow = number - (topRow * layout.cols);
            topCol = (blocksInTopRow - 1) / 2;
        }

        var faceCx = topCol * cell - totalW / 2 + size / 2;
        var faceCy = -topRow * cell - size + size / 2;

        this.drawFace(scene, container, faceCx, faceCy, size, number);

        // Number on the body — center of the bottom-center block
        var bodyRow = 0;
        var bodyCol = Math.floor((layout.cols - 1) / 2);
        if (layout.rows === 1 && layout.cols > 1) {
            bodyRow = 0;
            bodyCol = Math.floor((layout.cols - 1) / 2);
        }
        var numCx = bodyCol * cell - totalW / 2 + size / 2;
        var numCy = -bodyRow * cell - size + size / 2;

        // Only show number if it's not the same block as the face
        if (number > 1 || layout.cols > 1) {
            var fontSize = size * 0.5;
            var numText = scene.add.text(numCx, numCy, '' + number, {
                fontFamily: 'Arial Black, Arial, sans-serif',
                fontSize: fontSize + 'px',
                color: this.getTextColor(number),
                fontStyle: 'bold',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0.5);
            container.add(numText);
        }

        // Feet — two small rectangles below the bottom row
        var feetY = 0;
        var footW = size * 0.3;
        var footH = size * 0.15;
        var feetG = scene.add.graphics();
        feetG.fillStyle(0x000000, 0.5);
        // Left foot
        feetG.fillRoundedRect(-totalW / 2 + size * 0.1, feetY, footW, footH, 2);
        // Right foot
        feetG.fillRoundedRect(-totalW / 2 + size * 0.6, feetY, footW, footH, 2);
        container.add(feetG);

        return container;
    },

    drawFace: function (scene, container, cx, cy, size, number) {
        var g = scene.add.graphics();
        var eyeSpacing = size * 0.2;
        var eyeY = cy - size * 0.08;
        var eyeR = size * 0.07;

        // Eyes — white circles with black pupils
        // Left eye
        g.fillStyle(0xffffff, 1);
        g.fillCircle(cx - eyeSpacing, eyeY, eyeR + 1);
        g.fillStyle(0x000000, 1);
        g.fillCircle(cx - eyeSpacing, eyeY, eyeR * 0.55);

        // Right eye
        g.fillStyle(0xffffff, 1);
        g.fillCircle(cx + eyeSpacing, eyeY, eyeR + 1);
        g.fillStyle(0x000000, 1);
        g.fillCircle(cx + eyeSpacing, eyeY, eyeR * 0.55);

        // Smile — arc
        var smileY = cy + size * 0.12;
        g.lineStyle(2, 0x000000, 0.8);
        g.beginPath();
        g.arc(cx, smileY - size * 0.04, size * 0.15, 0.2, Math.PI - 0.2, false);
        g.strokePath();

        container.add(g);
    },

    getTextColor: function (number) {
        // Use dark text on light colors, white text on dark colors
        var light = [3, 7, 10]; // yellow, pink, white
        if (light.indexOf(number) !== -1) {
            return '#333333';
        }
        return '#ffffff';
    }
};
