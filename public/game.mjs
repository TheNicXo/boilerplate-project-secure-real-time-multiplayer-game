import Player from './Player.mjs';
import Collectible from './Collectible.mjs';

const socket = io();
const canvas = document.getElementById('game-window');
const context = canvas.getContext('2d');

let me = null;
let players = [];
let item = null;
const SPEED = 5;

function spawnRandom(max) {
    return Math.floor(Math.random() * (max - 40)) + 20;
}

socket.on('init', ({ id, playersList, collectible }) => {
    me = new Player({
        x: spawnRandom(canvas.width),
        y: spawnRandom(canvas.height),
        score: 0,
        id
    });
    players = playersList.map((p) => new Player(p));
    item = new Collectible(collectible);
    socket.emit('new-player', me);
});

socket.on('update-players', (playersList) => {
    players = playersList.map((p) => new Player(p));
});

socket.on('update-item', (collectible) => {
    item = new Collectible(collectible);
});

window.addEventListener('keydown', (e) => {
    if (!me) return;
    const k = e.key.toLowerCase();
    let dir = null;
    if (k === 'arrowup' || k === 'w' || k === 'z') dir = 'up';
    else if (k === 'arrowdown' || k === 's') dir = 'down';
    else if (k === 'arrowleft' || k === 'a' || k === 'q') dir = 'left';
    else if (k === 'arrowright' || k === 'd') dir = 'right';

    if (dir) {
        me.movePlayer(dir, SPEED);
        me.x = Math.max(0, Math.min(canvas.width - 30, me.x));
        me.y = Math.max(0, Math.min(canvas.height - 30, me.y));
        socket.emit('move-player', { id: me.id, x: me.x, y: me.y, score: me.score });

        if (item && me.collision(item)) {
            me.score += item.value;
            socket.emit('collect-item', { id: me.id, score: me.score });
        }
    }
});

function draw() {
    context.fillStyle = '#0f172a';
    context.fillRect(0, 0, canvas.width, canvas.height);

    if (item) {
        context.fillStyle = '#facc15';
        context.fillRect(item.x, item.y, 15, 15);
    }

    for (const p of players) {
        context.fillStyle = me && p.id === me.id ? '#38bdf8' : '#ef4444';
        context.fillRect(p.x, p.y, 30, 30);
    }

    if (me && players.length) {
        context.fillStyle = '#f8fafc';
        context.font = '16px system-ui';
        context.fillText(me.calculateRank(players), 14, 24);
    }

    requestAnimationFrame(draw);
}

draw();
