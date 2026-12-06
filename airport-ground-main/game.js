const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("score");
const flightsText = document.getElementById("flights");
const timeText = document.getElementById("time");
const statusText = document.getElementById("status");
const messageText = document.getElementById("message");

const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const finalScore = document.getElementById("finalScore");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

let running = false;
let score = 0;
let flights = 0;
let timeLeft = 120;
let lastTime = 0;
let spawnTimer = 0;
let collisionCooldown = 0;

const keys = {};

const plane = {
    x: 150,
    y: 150,
    angle: 0,
    speed: 0,
    targetX: 780,
    targetY: 150,
    active: true
};

const vehicle = {
    x: 350,
    y: 450,
    angle: 0,
    speed: 0,
    radius: 16
};

let otherPlanes = [];

function resetGame() {
    score = 0;
    flights = 0;
    timeLeft = 120;
    spawnTimer = 0;
    collisionCooldown = 0;

    plane.x = 150;
    plane.y = 150;
    plane.angle = 0;
    plane.speed = 0;
    plane.targetX = 780;
    plane.targetY = 150;
    plane.active = true;

    vehicle.x = 350;
    vehicle.y = 450;
    vehicle.angle = 0;
    vehicle.speed = 0;

    otherPlanes = [];

    updateUI();
}

function startGame() {
    resetGame();

    running = true;
    lastTime = performance.now();

    startScreen.classList.add("hidden");
    gameOverScreen.classList.add("hidden");

    statusText.textContent = "SIMULATION ACTIVE";
    messageText.textContent = "Aircraft cleared for taxi. Guide it to the terminal.";

    requestAnimationFrame(gameLoop);
}

function endGame() {
    running = false;

    statusText.textContent = "SIMULATION COMPLETE";
    finalScore.textContent =
        "Score: " + score + " | Flights completed: " + flights;

    gameOverScreen.classList.remove("hidden");
}

function updateUI() {
    scoreText.textContent = score;
    flightsText.textContent = flights;
    timeText.textContent = Math.max(0, Math.ceil(timeLeft));
}

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);

// Keyboard controls
window.addEventListener("keydown", function(event) {
    const key = event.key.toLowerCase();

    keys[key] = true;

    if (
        ["w", "a", "s", "d", "arrowup",
         "arrowdown", "arrowleft", "arrowright"].includes(key)
    ) {
        event.preventDefault();
    }
});

window.addEventListener("keyup", function(event) {
    keys[event.key.toLowerCase()] = false;
});

// Click to set aircraft destination
canvas.addEventListener("click", function(event) {
    if (!running) return;

    const rect = canvas.getBoundingClientRect();

    const mouseX =
        (event.clientX - rect.left) * (WIDTH / rect.width);

    const mouseY =
        (event.clientY - rect.top) * (HEIGHT / rect.height);

    plane.targetX = mouseX;
    plane.targetY = mouseY;

    messageText.textContent =
        "New taxi destination selected.";
});

// ------------------------------
// AIRPORT DRAWING
// ------------------------------

function drawAirport() {
    // Grass background
    ctx.fillStyle = "#315d42";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Grass decoration
    ctx.strokeStyle = "rgba(150, 210, 120, 0.15)";
    ctx.lineWidth = 2;

    for (let x = 0; x < WIDTH; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x - 100, HEIGHT);
        ctx.stroke();
    }

    // Main runway
    ctx.fillStyle = "#353c43";
    ctx.fillRect(70, 250, 820, 110);

    // Runway border
    ctx.strokeStyle = "#aeb6bd";
    ctx.lineWidth = 3;
    ctx.strokeRect(70, 250, 820, 110);

    // Runway center line
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.setLineDash([25, 18]);

    ctx.beginPath();
    ctx.moveTo(100, 305);
    ctx.lineTo(860, 305);
    ctx.stroke();

    ctx.setLineDash([]);

    // Runway numbers
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 25px Arial";
    ctx.fillText("09", 100, 290);
    ctx.fillText("27", 830, 290);

    // Taxiways
    drawTaxiway(150, 150, 780, 150);
    drawTaxiway(150, 450, 780, 450);
    drawTaxiway(480, 150, 480, 450);
    drawTaxiway(780, 150, 780, 450);

    // Terminal building
    ctx.fillStyle = "#8cabb9";
    ctx.fillRect(620, 40, 290, 80);

    ctx.fillStyle = "#d6e5eb";
    ctx.fillRect(635, 50, 260, 18);

    ctx.fillStyle = "#203d50";
    ctx.font = "bold 20px Arial";
    ctx.fillText("TERMINAL", 700, 95);

    // Terminal windows
    ctx.fillStyle = "#53d6ff";

    for (let x = 640; x < 890; x += 35) {
        ctx.fillRect(x, 72, 22, 15);
    }

    // Hangar
    ctx.fillStyle = "#657b89";
    ctx.fillRect(30, 40, 200, 80);

    ctx.fillStyle = "#d1e1e8";
    ctx.font = "bold 16px Arial";
    ctx.fillText("HANGAR", 90, 85);

    // Parking gates
    drawGate(780, 150, "G1");
    drawGate(780, 250, "G2");
    drawGate(780, 450, "G3");

    // Service road
    ctx.fillStyle = "#60686d";
    ctx.fillRect(250, 500, 500, 45);

    ctx.strokeStyle = "#f4e6a0";
    ctx.lineWidth = 2;
    ctx.setLineDash([15, 12]);

    ctx.beginPath();
    ctx.moveTo(250, 522);
    ctx.lineTo(750, 522);
    ctx.stroke();

    ctx.setLineDash([]);

    // Control tower
    ctx.fillStyle = "#c5d9e4";
    ctx.fillRect(35, 430, 65, 90);

    ctx.fillStyle = "#5d8298";
    ctx.fillRect(25, 415, 85, 25);

    ctx.fillStyle = "#53d6ff";
    ctx.fillRect(30, 415, 75, 12);

    ctx.fillStyle = "#ffffff";
    ctx.font = "12px Arial";
    ctx.fillText("TOWER", 45, 535);

    // Airport label
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = "bold 13px Arial";
    ctx.fillText("TAXIWAY A", 300, 140);
    ctx.fillText("TAXIWAY B", 300, 440);
}

function drawTaxiway(x1, y1, x2, y2) {
    ctx.strokeStyle = "#b5a86b";
    ctx.lineWidth = 42;
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = "#dfd29a";
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 12]);

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.setLineDash([]);
}

function drawGate(x, y, label) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(x - 35, y);
    ctx.lineTo(x + 20, y);
    ctx.lineTo(x + 20, y - 30);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px Arial";
    ctx.fillText(label, x + 30, y - 20);
}

// ------------------------------
// AIRCRAFT DRAWING
// ------------------------------

function drawPlane(x, y, angle, color = "#eaf4ff") {
    ctx.save();

    ctx.translate(x, y);
    ctx.rotate(angle);

    // Aircraft shadow
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(3, 5, 30, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main fuselage
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.lineTo(8, -7);
    ctx.lineTo(-25, -6);
    ctx.lineTo(-31, 0);
    ctx.lineTo(-25, 6);
    ctx.lineTo(8, 7);
    ctx.closePath();
    ctx.fill();

    // Wings
    ctx.fillStyle = "#a9c5d8";

    ctx.beginPath();
    ctx.moveTo(5, -5);
    ctx.lineTo(-8, -25);
    ctx.lineTo(-18, -25);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(5, 5);
    ctx.lineTo(-8, 25);
    ctx.lineTo(-18, 25);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();

    // Tail
    ctx.fillStyle = "#53d6ff";

    ctx.beginPath();
    ctx.moveTo(-20, -5);
    ctx.lineTo(-29, -15);
    ctx.lineTo(-32, -15);
    ctx.lineTo(-28, -3);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-20, 5);
    ctx.lineTo(-29, 15);
    ctx.lineTo(-32, 15);
    ctx.lineTo(-28, 3);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = "#16384f";
    ctx.beginPath();
    ctx.ellipse(23, 0, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// ------------------------------
// SERVICE VEHICLE
// ------------------------------

function drawVehicle() {
    ctx.save();

    ctx.translate(vehicle.x, vehicle.y);
    ctx.rotate(vehicle.angle);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(-14, -7, 32, 20);

    // Body
    ctx.fillStyle = "#f4b942";
    ctx.fillRect(-15, -10, 30, 20);

    // Cabin
    ctx.fillStyle = "#243b4c";
    ctx.fillRect(-5, -7, 11, 14);

    // Wheels
    ctx.fillStyle = "#101820";
    ctx.fillRect(-12, -13, 8, 5);
    ctx.fillRect(5, -13, 8, 5);
    ctx.fillRect(-12, 8, 8, 5);
    ctx.fillRect(5, 8, 8, 5);

    // Beacon
    ctx.fillStyle = "#ff3333";
    ctx.fillRect(-2, -3, 5, 6);

    ctx.restore();
}

// ------------------------------
// GAME UPDATE
// ------------------------------

function updatePlane(dt) {
    if (!plane.active) return;

    const dx = plane.targetX - plane.x;
    const dy = plane.targetY - plane.y;

    const distance = Math.hypot(dx, dy);

    if (distance > 5) {
        const targetAngle = Math.atan2(dy, dx);

        let difference = targetAngle - plane.angle;

        while (difference > Math.PI) difference -= Math.PI * 2;
        while (difference < -Math.PI) difference += Math.PI * 2;

        plane.angle += difference * Math.min(1, dt * 3);

        plane.speed = Math.min(95, plane.speed + 35 * dt);

        plane.x += Math.cos(plane.angle) * plane.speed * dt;
        plane.y += Math.sin(plane.angle) * plane.speed * dt;
    } else {
        plane.speed = 0;
    }

    // Keep aircraft inside airport
    plane.x = Math.max(35, Math.min(WIDTH - 35, plane.x));
    plane.y = Math.max(35, Math.min(HEIGHT - 35, plane.y));

    // Aircraft reaches terminal gate
    if (distance < 25 && plane.targetX > 700) {
        flights++;
        score += 100;

        messageText.textContent =
            "Flight arrived safely! +100 points.";

        plane.x = 150;
        plane.y = 150;
        plane.angle = 0;
        plane.speed = 0;
        plane.targetX = 780;
        plane.targetY = 150;

        updateUI();
    }
}

function updateVehicle(dt) {
    const acceleration = 130;
    const turnSpeed = 2.5;

    if (keys["w"] || keys["arrowup"]) {
        vehicle.speed += acceleration * dt;
    }

    if (keys["s"] || keys["arrowdown"]) {
        vehicle.speed -= acceleration * dt;
    }

    vehicle.speed *= 0.97;

    vehicle.speed = Math.max(-90, Math.min(120, vehicle.speed));

    if (keys["a"] || keys["arrowleft"]) {
        vehicle.angle -= turnSpeed * dt;
    }

    if (keys["d"] || keys["arrowright"]) {
        vehicle.angle += turnSpeed * dt;
    }

    vehicle.x += Math.cos(vehicle.angle) * vehicle.speed * dt;
    vehicle.y += Math.sin(vehicle.angle) * vehicle.speed * dt;

    vehicle.x = Math.max(20, Math.min(WIDTH - 20, vehicle.x));
    vehicle.y = Math.max(20, Math.min(HEIGHT - 20, vehicle.y));
}

// ------------------------------
// COLLISION DETECTION
// ------------------------------

function checkCollision() {
    const distance = Math.hypot(
        plane.x - vehicle.x,
        plane.y - vehicle.y
    );

    if (distance < 38 && collisionCooldown <= 0) {
        score = Math.max(0, score - 50);

        collisionCooldown = 2;

        messageText.textContent =
            "WARNING! Aircraft and vehicle too close. -50 points.";

        statusText.textContent = "COLLISION WARNING";

        updateUI();
    } else if (distance >= 38) {
        statusText.textContent = "SIMULATION ACTIVE";
    }
}

// ------------------------------
// MAIN GAME LOOP
// ------------------------------

function gameLoop(timestamp) {
    if (!running) return;

    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    timeLeft -= dt;
    collisionCooldown -= dt;

    if (timeLeft <= 0) {
        timeLeft = 0;
        updateUI();
        endGame();
        return;
    }

    updatePlane(dt);
    updateVehicle(dt);
    checkCollision();

    drawAirport();

    // Destination marker
    ctx.strokeStyle = "#53d6ff";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(plane.targetX, plane.targetY, 18, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(plane.targetX - 25, plane.targetY);
    ctx.lineTo(plane.targetX + 25, plane.targetY);
    ctx.moveTo(plane.targetX, plane.targetY - 25);
    ctx.lineTo(plane.targetX, plane.targetY + 25);
    ctx.stroke();

    drawPlane(plane.x, plane.y, plane.angle);
    drawVehicle();

    updateUI();

    requestAnimationFrame(gameLoop);
}

// Initial airport preview
drawAirport();
drawPlane(150, 150, 0);
drawVehicle();