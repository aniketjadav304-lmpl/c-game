
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
 
function drawRoad(roadOffset) {

    // Grass background
    ctx.fillStyle = "#267339";
    ctx.fillRect(0, 0, 480, 640);

    // Main road
    ctx.fillStyle = "#353535";
    ctx.fillRect(60, 0, 360, 640);

    // Road edge lines
    ctx.fillStyle = "#eeeeee";
    ctx.fillRect(65, 0, 5, 640);
    ctx.fillRect(410, 0, 5, 640);

    // Moving lane markings
    ctx.fillStyle = "#ffffff";

    for (let y = -100; y < 700; y += 100) {

        const position = y + roadOffset;

        ctx.fillRect(178, position, 5, 50);
        ctx.fillRect(298, position, 5, 50);
    }
}

function drawPlayerCar(x, y) {
    drawCar(x, y, "#ff3030");
}

function drawEnemyCar(x, y) {
    drawCar(x, y, "#2589ff");
}

function drawCar(x, y, color) {
    // Car body
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 48, 85);

    // Windows
    ctx.fillStyle = "#9ed8ed";
    ctx.fillRect(x + 8, y + 12, 32, 22);
    ctx.fillRect(x + 8, y + 52, 32, 16);

    // Wheels
    ctx.fillStyle = "#111111";
    ctx.fillRect(x - 5, y + 12, 7, 20);
    ctx.fillRect(x + 46, y + 12, 7, 20);
    ctx.fillRect(x - 5, y + 55, 7, 20);
    ctx.fillRect(x + 46, y + 55, 7, 20);

    // Headlights
    ctx.fillStyle = "#fff5a5";
    ctx.fillRect(x + 5, y + 2, 10, 5);
    ctx.fillRect(x + 33, y + 2, 10, 5);
}

function renderGame(game) {
    drawRoad(game.roadOffset);

    // Draw enemy cars
    game.enemies.forEach(enemy => {
        drawEnemyCar(enemy.x, enemy.y);
    });

    // Draw player car last
    drawPlayerCar(game.playerX, game.playerY);
}
