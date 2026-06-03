const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const GAME_STATE = { NORMAL: 'normal', RAINING: 'raining', SHELTER: 'shelter' };

const player = {
    x: canvas.width / 2, y: canvas.height - 100, radius: 20,
    velocityX: 0, velocityY: 0, energy: 100, maxEnergy: 100,
    size: 1, maxSize: 3, onGround: false,
    jump: () => { if (player.onGround) { player.velocityY = -12; player.onGround = false; } }
};

const keys = {};
window.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === ' ') { e.preventDefault(); player.jump(); }
});
window.addEventListener('keyup', (e) => { keys[e.key] = false; });

canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left, mouseY = e.clientY - rect.top;
    food.forEach((f, i) => {
        if (Math.hypot(mouseX - f.x, mouseY - f.y) < 50) eatFood(i);
    });
});

const food = [];
function spawnFood() {
    if (food.length < 10) {
        food.push({
            x: Math.random() * canvas.width,
            y: Math.random() * (canvas.height - 200),
            radius: 5,
            type: Math.random() > 0.7 ? 'premium' : 'normal'
        });
    }
}

function eatFood(index) {
    const f = food[index], energyGain = f.type === 'premium' ? 30 : 15;
    player.energy = Math.min(player.maxEnergy, player.energy + energyGain);
    if (player.energy > 60) {
        player.size = Math.min(player.maxSize, player.size + 0.1);
        player.radius = 20 * player.size;
    }
    food.splice(index, 1);
}

const creatures = [];
function spawnCreature() {
    if (creatures.length < 3 + gameState.rainCycle) {
        creatures.push({
            x: Math.random() * canvas.width,
            y: Math.random() * (canvas.height - 300) + 50,
            radius: 15,
            velocityX: (Math.random() - 0.5) * 4,
            velocityY: 0,
            onGround: false,
            type: Math.random() > 0.7 ? 'hunter' : 'scavenger'
        });
    }
}

function updateCreatures() {
    creatures.forEach((creature) => {
        creature.x += creature.velocityX;
        creature.velocityY += 0.3;
        creature.y += creature.velocityY;
        if (creature.y + creature.radius >= canvas.height - 50) {
            creature.y = canvas.height - 50 - creature.radius;
            creature.velocityY = 0;
            creature.onGround = true;
        } else {
            creature.onGround = false;
        }
        if (creature.x - creature.radius < 0 || creature.x + creature.radius > canvas.width) {
            creature.velocityX *= -1;
        }
        if (creature.type === 'hunter') {
            const dist = Math.hypot(creature.x - player.x, creature.y - player.y);
            if (dist < 200) {
                creature.velocityX += (player.x - creature.x) * 0.01;
            }
        }
        const dist = Math.hypot(creature.x - player.x, creature.y - player.y);
        if (dist < creature.radius + player.radius) {
            if (player.size > 1.5) {
                creatures.splice(creatures.indexOf(creature), 1);
                player.energy += 20;
            } else {
                player.energy -= 30;
            }
        }
    });
}

const gameState = {
    state: GAME_STATE.NORMAL, rainCycle: 0, rainTimer: 0,
    rainDuration: 40, cycleDuration: 60, inShelter: false
};

function updateWeather() {
    gameState.rainTimer++;
    if (gameState.rainTimer >= gameState.cycleDuration) {
        gameState.rainTimer = 0;
        gameState.rainCycle = (gameState.rainCycle + 1) % 3;
    }
    gameState.state = gameState.rainTimer < gameState.rainDuration ? GAME_STATE.RAINING : GAME_STATE.NORMAL;
    gameState.inShelter = player.y > canvas.height - 80;
    if (gameState.state === GAME_STATE.RAINING && !gameState.inShelter) {
        player.energy -= 0.3;
    }
}

function update() {
    player.velocityX *= 0.9;
    if (keys['ArrowLeft'] || keys['a']) player.velocityX = -6;
    if (keys['ArrowRight'] || keys['d']) player.velocityX = 6;
    player.velocityY += 0.4;
    player.y += player.velocityY;
    player.x += player.velocityX;
    if (player.y + player.radius >= canvas.height - 50) {
        player.y = canvas.height - 50 - player.radius;
        player.velocityY = 0;
        player.onGround = true;
    } else {
        player.onGround = false;
    }
    if (player.x - player.radius < 0) player.x = player.radius;
    if (player.x + player.radius > canvas.width) player.x = canvas.width - player.radius;
    player.energy -= 0.1;
    if (player.energy <= 0) {
        player.energy = 100;
        player.size = 1;
        player.radius = 20;
    }
    updateWeather();
    updateCreatures();
    if (Math.random() < 0.02) spawnFood();
    if (Math.random() < 0.01) spawnCreature();
}

function draw() {
    ctx.fillStyle = gameState.state === GAME_STATE.RAINING ? '#1a2a4e' : '#2a2a4e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (gameState.state === GAME_STATE.RAINING) {
        ctx.strokeStyle = 'rgba(150, 200, 255, 0.3)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 20; i++) {
            const x = (Date.now() * 0.3 + i * 40) % canvas.width;
            const y = (Date.now() * 2 + i * 30) % canvas.height;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - 5, y + 15);
            ctx.stroke();
        }
    }
    ctx.fillStyle = '#4a4a6a';
    ctx.fillRect(0, canvas.height - 50, canvas.width, 50);
    ctx.fillStyle = '#6a6a8a';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🏠 SHELTER', canvas.width / 2, canvas.height - 20);
    food.forEach((f) => {
        ctx.fillStyle = f.type === 'premium' ? '#ff6b9d' : '#ffb347';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
    });
    creatures.forEach((creature) => {
        ctx.fillStyle = creature.type === 'hunter' ? '#ff4444' : '#ffaa44';
        ctx.beginPath();
        ctx.arc(creature.x, creature.y, creature.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(creature.x - 5, creature.y - 5, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(creature.x + 5, creature.y - 5, 3, 0, Math.PI * 2);
        ctx.fill();
    });
    const hue = 120 + (player.size / player.maxSize) * 60;
    ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(player.x - player.radius * 0.4, player.y - player.radius * 0.3, player.radius * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(player.x + player.radius * 0.4, player.y - player.radius * 0.3, player.radius * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = gameState.state === GAME_STATE.RAINING ? '#ff6b6b' : '#6bff6b';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(gameState.state === GAME_STATE.RAINING ? '🌧️ RAINING!' : '☀️ Clear', 10, 30);
}

function updateUI() {
    document.getElementById('energy').textContent = Math.max(0, Math.floor(player.energy));
    document.getElementById('size').textContent = player.size.toFixed(1);
    document.getElementById('rainTimer').textContent = Math.max(0, Math.floor(gameState.cycleDuration - gameState.rainTimer));
    document.getElementById('creatures').textContent = creatures.length;
}

function gameLoop() {
    update();
    draw();
    updateUI();
    requestAnimationFrame(gameLoop);
}

gameLoop();