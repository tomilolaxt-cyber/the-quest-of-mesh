// ============================================================
// THE QUEST FOR THE MESH - 2D Anime Action Adventure
// ============================================================

var Game = (function() {

var canvas, ctx;
var W, H;
var cam = { x: 0, y: 0 };
var time = 0, dt = 0, lastTime = 0;
var keys = {};
var phase = 'title'; // title, playing
var combo = 0, comboTimer = 0;
var shopOpen = false, dlgOpen = false;
var dashCooldown = 0, attackCd = 0, specialCd = 0;

// === PLAYER ===
var P = {
    x: 0, y: 0, vx: 0, vy: 0,
    w: 32, h: 56,
    hp: 200, mhp: 200, sp: 100, msp: 100,
    money: 5000, lv: 1, xp: 0,
    speed: 280, facing: 1, // 1=right, -1=left
    grounded: true,
    weapon: 0, // index
    inVehicle: false, vehicleRef: null,
    attacking: false, atkFrame: 0,
    dashing: false, dashTime: 0,
    hasMesh: true, // EVERYONE GETS IT
    meshGlow: 0,
};

var weapons = [
    { name: 'Katana', type: 'melee', dmg: 40, range: 60, speed: 0.25, icon: '⚔️', color: '#88ccff' },
    { name: 'Dual Blades', type: 'melee', dmg: 30, range: 50, speed: 0.15, icon: '🗡️', color: '#ff88cc' },
    { name: 'Greatsword', type: 'melee', dmg: 80, range: 75, speed: 0.45, icon: '🔱', color: '#ffaa44' },
    { name: 'Pistol', type: 'gun', dmg: 25, range: 400, speed: 0.2, icon: '🔫', color: '#ffff44', ammo: 60, maxAmmo: 60 },
    { name: 'Shotgun', type: 'gun', dmg: 60, range: 200, speed: 0.6, icon: '💥', color: '#ff4444', ammo: 20, maxAmmo: 20 },
    { name: 'SMG', type: 'gun', dmg: 12, range: 350, speed: 0.06, icon: '🔫', color: '#44ff44', ammo: 200, maxAmmo: 200 },
    { name: 'Sniper', type: 'gun', dmg: 120, range: 600, speed: 1.2, icon: '🎯', color: '#aa44ff', ammo: 10, maxAmmo: 10 },
    { name: 'RPG', type: 'gun', dmg: 250, range: 500, speed: 2.0, icon: '🚀', color: '#ff6600', ammo: 3, maxAmmo: 3 },
];

// === WORLD ===
var WORLD_W = 6000, WORLD_H = 1200;
var platforms = [];
var buildings = [];
var vehicles = [];
var enemies = [];
var npcs = [];
var projectiles = [];
var particles = [];
var pickups = [];

// === MISSIONS ===
var missions = [
    // === ACT 1: THE AWAKENING ===
    { t: 'The Awakening', d: 'Talk to Master Kai', done: false, npc: 'Master Kai', act: 1 },
    { t: 'Training', d: 'Defeat 3 enemies to prove yourself', done: false, k: 0, kn: 3, act: 1 },
    { t: 'First Cursed Energy', d: 'Enter the purple portal', done: false, portal: 0, act: 1 },
    { t: 'Power Rising', d: 'Defeat 5 more enemies with your new power', done: false, k: 0, kn: 5, act: 1 },
    { t: 'The Blue Jewel', d: 'Collect the Miraculous Blue Jewel', done: false, jewel: 0, act: 1 },
    { t: 'Seek the Informant', d: 'Find Shadow in the east', done: false, npc: 'Shadow', act: 1 },

    // === ACT 2: THE CURSED DESERT ===
    { t: 'Into the Desert', d: 'Enter the red portal (Domain: Void Gate)', done: false, portal: 1, act: 2 },
    { t: 'Desert Warlords', d: 'Defeat 8 desert enemies', done: false, k: 0, kn: 8, act: 2 },
    { t: 'The Green Jewel', d: 'Collect the Miraculous Green Jewel', done: false, jewel: 1, act: 2 },
    { t: 'Speed Trial', d: 'Drive a Lambo past the 3000 mark', done: false, loc: 3000, act: 2 },
    { t: 'Blade Queen\'s Test', d: 'Talk to Blade Queen', done: false, npc: 'Blade Queen', act: 2 },
    { t: 'Blade Queen\'s Challenge', d: 'Defeat 12 enemies without stopping', done: false, k: 0, kn: 12, act: 2 },

    // === ACT 3: THE CRYSTAL CAVES ===
    { t: 'Crystal Depths', d: 'Enter the blue portal (Cursed Surge)', done: false, portal: 2, act: 3 },
    { t: 'Crystal Guardians', d: 'Defeat 10 crystal enemies', done: false, k: 0, kn: 10, act: 3 },
    { t: 'The Gold Jewel', d: 'Collect the Miraculous Gold Jewel', done: false, jewel: 2, act: 3 },
    { t: 'Arms Deal', d: 'Talk to Vex the arms dealer', done: false, npc: 'Vex', act: 3 },
    { t: 'Massacre Protocol', d: 'Defeat 15 enemies', done: false, k: 0, kn: 15, act: 3 },
    { t: 'The Oracle Speaks', d: 'Find and talk to the Oracle', done: false, npc: 'Oracle', act: 3 },

    // === ACT 4: THE INFINITE ABYSS ===
    { t: 'The Final Portal', d: 'Enter the gold portal (Domain: Infinite Abyss)', done: false, portal: 3, act: 4 },
    { t: 'Abyss Demons', d: 'Defeat 14 abyss enemies', done: false, k: 0, kn: 14, act: 4 },
    { t: 'Total Carnage', d: 'Defeat 20 more enemies', done: false, k: 0, kn: 20, act: 4 },
    { t: 'Race to the Arena', d: 'Reach position 5500', done: false, loc: 5500, act: 4 },

    // === ACT 5: THE FINAL BATTLE ===
    { t: 'FINAL BOSS: The Mesh Master', d: 'Defeat the Mesh Master in combat', done: false, boss: true, k: 0, kn: 1, act: 5 },
];
var curMission = 0;
var boss = null;
var bossActive = false;
var bossDefeated = false;

// === PORTALS & JEWELS & CURSED ENERGY ===
var portals = [];
var jewels = [];
var cursedEnergy = 0;
var domainExpansions = 0;
var jewelsCollected = 0;

// === SHOP ===
var shopItems = [
    { name: 'Health Pack', desc: 'Full HP restore', price: 100, fn: function() { P.hp = P.mhp; } },
    { name: 'Max HP +50', desc: 'Permanent upgrade', price: 400, fn: function() { P.mhp += 50; P.hp = P.mhp; } },
    { name: 'SP Boost', desc: 'Max SP +30', price: 300, fn: function() { P.msp += 30; P.sp = P.msp; } },
    { name: 'Ammo Refill', desc: 'All guns refilled', price: 150, fn: function() { weapons.forEach(function(w) { if (w.ammo !== undefined) w.ammo = w.maxAmmo; }); } },
    { name: 'Damage +25%', desc: 'All weapons stronger', price: 600, fn: function() { weapons.forEach(function(w) { w.dmg = Math.floor(w.dmg * 1.25); }); } },
    { name: 'Lambo Keys', desc: 'Spawn a Lamborghini', price: 2000, fn: function() { vehicles.push(makeVehicle(P.x + 100, 'lambo')); } },
];

// === INIT ===
function init() {
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('keydown', function(e) { keys[e.code] = true; handleKey(e.code); });
    document.addEventListener('keyup', function(e) { keys[e.code] = false; });
}

function resize() {
    W = canvas.width = innerWidth;
    H = canvas.height = innerHeight;
}

var konamiBuffer = [];
var konamiDone = false;

function handleKey(code) {
    if (phase === 'title') return;
    if (code === 'KeyB') toggleShop();
    if (code === 'Space' && dlgOpen) { closeDlg(); return; }
    if (code === 'KeyE') tryInteract();
    if (code === 'Digit1') P.weapon = (P.weapon + 1) % weapons.length;
    if (code === 'Digit2') P.weapon = (P.weapon - 1 + weapons.length) % weapons.length;
    if (code === 'KeyV') activateDomainExpansion();
}

// === START ===
function start() {
    phase = 'playing';
    document.getElementById('title').classList.add('hidden');
    document.getElementById('hud').style.display = 'block';
    generateWorld();
    notify('⚡ THE MESH IS YOURS ⚡', 'All weapons. You rule. Press B for shop.');
    msg('J=attack K=special L=shoot Space=dash E=interact 1/2=switch weapon');
    lastTime = performance.now();
    loop();
}

// === WORLD GEN ===
function generateWorld() {
    // Ground
    platforms.push({ x: -200, y: H - 80, w: WORLD_W + 400, h: 200, color: '#1a1a2a' });

    // City platforms / rooftops
    for (var i = 0; i < 30; i++) {
        var px = 300 + i * 180 + Math.random() * 80;
        var py = H - 80 - 60 - Math.random() * 200;
        platforms.push({ x: px, y: py, w: 80 + Math.random() * 100, h: 14, color: '#2a2a3a' });
    }

    // Buildings (background visual)
    for (var b = 0; b < 40; b++) {
        var bx = -100 + b * 150 + Math.random() * 50;
        var bh = 100 + Math.random() * 250;
        buildings.push({ x: bx, y: H - 80 - bh, w: 60 + Math.random() * 60, h: bh, color: randomFrom(['#1a2030','#1f2535','#15202a','#222838','#1a1828']) });
    }

    // Vehicles
    vehicles.push(makeVehicle(400, 'lambo'));
    vehicles.push(makeVehicle(1200, 'lambo'));
    vehicles.push(makeVehicle(2500, 'sports'));
    vehicles.push(makeVehicle(3800, 'lambo'));

    // NPCs
    npcs.push({ x: 200, y: H - 80 - 56, name: 'Master Kai', portrait: '🥋', color: '#4488ff',
        lines: ["The Mesh chose you... but you must earn its full power.", "Four portals. Four realms. Each one harder than the last.", "Train hard. The Mesh Master waits at the end of everything."] });
    npcs.push({ x: 1800, y: H - 80 - 56, name: 'Shadow', portrait: '🥷', color: '#9944ff',
        lines: ["The desert portal is next. It's no joke in there.", "I lost 3 men to the Void. You survived it alone. Impressive.", "The Blade Queen guards the path forward. Earn her respect."] });
    npcs.push({ x: 3200, y: H - 80 - 56, name: 'Blade Queen', portrait: '👑', color: '#ff44aa',
        lines: ["You cleared the desert? Good. The Crystal Caves are worse.", "Twelve of my warriors couldn't finish what you just did.", "The Mesh Master fears you. I can feel it from here."] });
    npcs.push({ x: 4000, y: H - 80 - 56, name: 'Vex', portrait: '🔧', color: '#44ff88',
        lines: ["The Crystal Caves change people. You look different.", "Your weapons are maxed but your spirit needs more.", "The Oracle knows the truth about the Mesh Master. Find her."] });
    npcs.push({ x: 4800, y: H - 80 - 56, name: 'Oracle', portrait: '🔮', color: '#ffaa44',
        lines: ["The Mesh Master was once human... like you.", "He created the Mesh to rule, but it rejected him.", "One final portal remains. The Infinite Abyss. Then... him."] });

    // Enemies
    for (var e = 0; e < 40; e++) {
        var ex = 500 + e * 130 + Math.random() * 60;
        enemies.push(makeEnemy(ex, randomFrom(['thug','ninja','heavy'])));
    }

    // Portals (glowing gates - only visible when their quest is active)
    portals.push({ x: 700, y: H - 80 - 80, w: 40, h: 80, color: '#aa44ff', name: 'Cursed Portal', active: true, id: 0, biome: 'void' });
    portals.push({ x: 2400, y: H - 80 - 80, w: 40, h: 80, color: '#ff2244', name: 'Void Gate', active: true, id: 1, biome: 'desert' });
    portals.push({ x: 3600, y: H - 80 - 80, w: 40, h: 80, color: '#4488ff', name: 'Crystal Depths', active: true, id: 2, biome: 'crystal' });
    portals.push({ x: 5000, y: H - 80 - 80, w: 40, h: 80, color: '#f0c040', name: 'Infinite Abyss', active: true, id: 3, biome: 'abyss' });

    // Miraculous Jewels (floating collectibles)
    jewels.push({ x: 1900, y: H - 80 - 100, color: '#44aaff', name: 'Blue Jewel', collected: false, id: 0 });
    jewels.push({ x: 3400, y: H - 80 - 120, color: '#44ff88', name: 'Green Jewel', collected: false, id: 1 });
    jewels.push({ x: 4600, y: H - 80 - 90, color: '#f0c040', name: 'Gold Jewel', collected: false, id: 2 });
}

function makeVehicle(x, type) {
    return { x: x, y: H - 80 - 28, type: type, w: type === 'lambo' ? 90 : 70, h: 28, speed: type === 'lambo' ? 600 : 450, color: randomFrom(['#cc0000','#ffcc00','#0066ff','#111111','#ff6600','#00cc66']) };
}

function makeEnemy(x, type) {
    var hp = type === 'heavy' ? 120 : type === 'ninja' ? 40 : 60;
    return { x: x, y: H - 80 - 48, w: 28, h: 48, hp: hp, mhp: hp, type: type, vx: 0, facing: -1, state: 'patrol', atkCd: 0, dead: false, dmg: type === 'heavy' ? 20 : 10, speed: type === 'ninja' ? 200 : 100, color: type === 'heavy' ? '#884422' : type === 'ninja' ? '#333355' : '#553333', hitFlash: 0 };
}

// === UPDATE ===
function update() {
    if (dlgOpen || shopOpen) return;

    // Player movement
    var moveX = 0;
    if (keys['KeyA'] || keys['ArrowLeft']) { moveX = -1; P.facing = -1; }
    if (keys['KeyD'] || keys['ArrowRight']) { moveX = 1; P.facing = 1; }

    if (P.inVehicle) {
        var v = P.vehicleRef;
        v.x += moveX * v.speed * dt;
        P.x = v.x; P.y = v.y - 20;
        // Mission check
        var m = missions[curMission];
        if (m && m.loc && !m.done && P.x > m.loc) completeMission();
    } else {
        // Ground movement
        P.vx = moveX * P.speed;

        // Dash
        if (keys['Space'] && dashCooldown <= 0 && P.sp >= 20) {
            P.dashing = true; P.dashTime = 0.15;
            P.vx = P.facing * 700;
            P.sp -= 20;
            dashCooldown = 0.5;
            spawnDashParticles();
        }
        if (P.dashing) { P.dashTime -= dt; if (P.dashTime <= 0) P.dashing = false; }
        if (dashCooldown > 0) dashCooldown -= dt;

        // Jump
        if ((keys['KeyW'] || keys['ArrowUp']) && P.grounded) {
            P.vy = -550; P.grounded = false;
        }

        // Gravity
        P.vy += 1400 * dt;
        P.x += P.vx * dt;
        P.y += P.vy * dt;

        // Platform collision
        P.grounded = false;
        platforms.forEach(function(pl) {
            if (P.x + P.w / 2 > pl.x && P.x - P.w / 2 < pl.x + pl.w) {
                if (P.y + P.h > pl.y && P.y + P.h < pl.y + 30 && P.vy > 0) {
                    P.y = pl.y - P.h;
                    P.vy = 0;
                    P.grounded = true;
                }
            }
        });

        // World bounds
        P.x = Math.max(0, Math.min(WORLD_W, P.x));

        // Attack
        if (keys['KeyF'] && attackCd <= 0) meleeAttack();
        if (keys['KeyJ'] && attackCd <= 0) meleeAttack();
        if (keys['KeyY'] && attackCd <= 0) gunAttack();
        if (keys['KeyL'] && attackCd <= 0) gunAttack();
        if (keys['KeyK'] && specialCd <= 0 && P.sp >= 40) specialAttack();
    }

    if (attackCd > 0) attackCd -= dt;
    if (specialCd > 0) specialCd -= dt;

    // SP regen
    P.sp = Math.min(P.msp, P.sp + 15 * dt);

    // Domain cooldown
    if (domainCooldown > 0) domainCooldown -= dt;
    if (domainActive) { domainTimer -= dt; if (domainTimer <= 0) domainActive = false; }

    // Mesh glow
    P.meshGlow = (Math.sin(time * 4) + 1) * 0.5;

    // Update enemies
    enemies.forEach(function(e) {
        if (e.dead) return;
        var dist = Math.abs(e.x - P.x);
        if (e.hitFlash > 0) e.hitFlash -= dt;

        if (dist < 300) {
            e.state = 'chase';
            var dir = P.x > e.x ? 1 : -1;
            e.facing = dir;
            if (dist > 40) e.x += dir * e.speed * dt;
            else if (e.atkCd <= 0) {
                // Attack player
                if (!P.dashing) {
                    P.hp -= e.dmg;
                    spawnHitParticles(P.x, P.y + 20, '#ff4444');
                    if (P.hp <= 0) P.hp = P.mhp; // Mesh = can't die
                }
                e.atkCd = 1.0;
            }
        } else {
            e.state = 'patrol';
            e.x += Math.sin(time + e.x * 0.01) * 30 * dt;
        }
        if (e.atkCd > 0) e.atkCd -= dt;
    });

    // Update projectiles
    for (var i = projectiles.length - 1; i >= 0; i--) {
        var p = projectiles[i];
        p.x += p.vx * dt;
        p.life -= dt;
        if (p.life <= 0) { projectiles.splice(i, 1); continue; }
        // Hit enemies
        enemies.forEach(function(e) {
            if (e.dead) return;
            if (Math.abs(p.x - e.x) < 30 && Math.abs(p.y - e.y - 24) < 30) {
                hitEnemy(e, p.dmg);
                p.life = 0;
            }
        });
        // Hit boss
        if (boss && !boss.dead && !p.fromBoss) {
            if (Math.abs(p.x - boss.x) < 40 && Math.abs(p.y - boss.y - 40) < 50) {
                hitBoss(p.dmg);
                p.life = 0;
            }
        }
    }

    // Update particles
    for (var j = particles.length - 1; j >= 0; j--) {
        var pt = particles[j];
        pt.x += pt.vx * dt; pt.y += pt.vy * dt;
        pt.vy += 400 * dt; pt.life -= dt;
        if (pt.life <= 0) particles.splice(j, 1);
    }

    // Combo timer
    if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) combo = 0; }

    // Enemy respawn - if current mission needs kills and not enough alive enemies nearby
    var m = missions[curMission];
    if (m && m.kn && !m.done) {
        var aliveCount = 0;
        enemies.forEach(function(e) { if (!e.dead) aliveCount++; });
        if (aliveCount < 5) {
            // Spawn a few more near the player
            for (var ri = 0; ri < 3; ri++) {
                var rx = P.x + 300 + Math.random() * 400;
                var newEnemy = makeEnemy(rx, randomFrom(['thug','ninja','heavy']));
                enemies.push(newEnemy);
            }
        }
    }

    // Boss
    if (bossActive) updateBoss();

    // Arena
    if (arenaActive) updateArena();

    // Portal collision
    portals.forEach(function(portal) {
        if (!portal.active) return;
        if (Math.abs(P.x - portal.x) < 30 && Math.abs(P.y - portal.y + 20) < 60) {
            var m = missions[curMission];
            if (m && m.portal !== undefined && m.portal === portal.id && !m.done) {
                portal.active = false;
                enterPortalArena(portal);
            }
        }
    });

    // Jewel collection
    jewels.forEach(function(jewel) {
        if (jewel.collected) return;
        if (Math.abs(P.x - jewel.x) < 30 && Math.abs(P.y - (jewel.y - 10)) < 40) {
            var m = missions[curMission];
            if (m && m.jewel !== undefined && m.jewel === jewel.id && !m.done) {
                jewel.collected = true;
                jewelsCollected++;
                P.mhp += 30; P.hp = P.mhp;
                P.msp += 20; P.sp = P.msp;
                spawnJewelFX(jewel.x, jewel.y, jewel.color);
                notify('💎 ' + jewel.name.toUpperCase(), 'Miraculous power absorbed! +30 HP +20 SP');
                msg(jewel.name + ' collected! (' + jewelsCollected + '/3)');
                completeMission();
            }
        }
    });

    // Boss projectile collision with player
    for (var bp = projectiles.length - 1; bp >= 0; bp--) {
        var bpr = projectiles[bp];
        if (bpr.fromBoss && Math.abs(bpr.x - P.x) < 20 && Math.abs(bpr.y - P.y - 28) < 30) {
            if (!P.dashing) { P.hp -= bpr.dmg; spawnHitParticles(P.x, P.y + 20, '#ff00ff'); if (P.hp <= 0) P.hp = 1; }
            bpr.life = 0;
        }
    }

    // Camera
    cam.x += (P.x - W / 2 - cam.x) * 5 * dt;
    cam.y += (P.y - H / 2 + 100 - cam.y) * 3 * dt;
}

// === COMBAT ===
function meleeAttack() {
    var w = weapons[P.weapon];
    if (w.type !== 'melee') { P.weapon = 0; return meleeAttack(); }
    attackCd = w.speed;
    P.attacking = true; P.atkFrame = 0.15;
    setTimeout(function() { P.attacking = false; }, 150);

    // Slash visual
    spawnSlash(P.x + P.facing * 30, P.y + 20, w.color);

    enemies.forEach(function(e) {
        if (e.dead) return;
        var dx = e.x - P.x;
        if (Math.abs(dx) < w.range && dx * P.facing > -20 && Math.abs(e.y - P.y) < 50) {
            hitEnemy(e, w.dmg * (P.hasMesh ? 3 : 1));
        }
    });

    // Hit boss with melee
    if (boss && !boss.dead) {
        var bdx = boss.x - P.x;
        if (Math.abs(bdx) < w.range + 20 && bdx * P.facing > -20 && Math.abs(boss.y - P.y) < 60) {
            hitBoss(w.dmg * (P.hasMesh ? 3 : 1));
        }
    }
}

function gunAttack() {
    var w = weapons[P.weapon];
    if (w.type !== 'gun') { P.weapon = 3; return gunAttack(); }
    if (w.ammo <= 0) { msg('No ammo! Buy refill (B)'); return; }
    w.ammo--;
    attackCd = w.speed;

    projectiles.push({ x: P.x + P.facing * 20, y: P.y + 22, vx: P.facing * 900, dmg: w.dmg * (P.hasMesh ? 3 : 1), life: 1.5, color: w.color });
    spawnMuzzleFlash(P.x + P.facing * 25, P.y + 22);
}

function specialAttack() {
    P.sp -= 40;
    specialCd = 1.5;
    // AOE blast
    var range = 150;
    spawnSpecialFX(P.x, P.y + 20);
    enemies.forEach(function(e) {
        if (e.dead) return;
        if (Math.abs(e.x - P.x) < range && Math.abs(e.y - P.y) < 100) {
            hitEnemy(e, 100 * (P.hasMesh ? 3 : 1));
        }
    });
    // Hit boss
    if (boss && !boss.dead && Math.abs(boss.x - P.x) < range + 30) {
        hitBoss(100 * (P.hasMesh ? 3 : 1));
    }
}

// === DOMAIN EXPANSION ===
var domainCooldown = 0;
var domainActive = false;
var domainTimer = 0;

function activateDomainExpansion() {
    if (domainExpansions <= 0) { msg("No Domain Expansion unlocked yet! Enter a red or gold portal."); return; }
    if (domainCooldown > 0) { msg("Domain on cooldown! (" + Math.ceil(domainCooldown) + "s)"); return; }
    if (P.sp < 80) { msg("Not enough SP! Need 80."); return; }

    P.sp -= 80;
    domainActive = true;
    domainTimer = 3.0; // 3 seconds of domain
    domainCooldown = 15; // 15 second cooldown

    var domainName = domainExpansions >= 2 ? 'INFINITE ABYSS' : 'VOID GATE';
    var dmg = domainExpansions >= 2 ? 300 : 150;

    notify('🌀 DOMAIN EXPANSION', domainName + '!');
    msg('DOMAIN EXPANSION: ' + domainName + '!');

    // Hit everything on screen
    enemies.forEach(function(e) {
        if (e.dead) return;
        if (Math.abs(e.x - P.x) < 500) {
            hitEnemy(e, dmg);
        }
    });
    if (boss && !boss.dead && Math.abs(boss.x - P.x) < 500) {
        hitBoss(dmg);
    }

    // Big visual explosion
    spawnDomainFX();
}

function spawnDomainFX() {
    var color = domainExpansions >= 2 ? '#f0c040' : '#ff2244';
    for (var i = 0; i < 50; i++) {
        var a = (i / 50) * Math.PI * 2;
        var dist = 50 + Math.random() * 200;
        particles.push({
            x: P.x + Math.cos(a) * dist * 0.3,
            y: P.y + 20 + Math.sin(a) * dist * 0.2,
            vx: Math.cos(a) * dist,
            vy: Math.sin(a) * dist - 50,
            life: 0.8 + Math.random() * 0.4,
            color: color,
            size: 6 + Math.random() * 8
        });
    }
    // Ring of white
    for (var j = 0; j < 30; j++) {
        var a2 = (j / 30) * Math.PI * 2;
        particles.push({
            x: P.x, y: P.y + 20,
            vx: Math.cos(a2) * 400,
            vy: Math.sin(a2) * 200,
            life: 0.5,
            color: '#ffffff',
            size: 4 + Math.random() * 5
        });
    }
}

function hitEnemy(e, dmg) {
    e.hp -= dmg;
    e.hitFlash = 0.1;
    e.x += P.facing * 20; // Knockback
    spawnHitParticles(e.x, e.y + 20, '#ffaa44');
    combo++; comboTimer = 2;
    updateCombo();

    if (e.hp <= 0) {
        e.dead = true;
        P.xp += 15; P.money += 20 + Math.floor(Math.random() * 30);
        spawnDeathParticles(e.x, e.y + 24, e.color);
        // Mission
        var m = missions[curMission];
        if (m && m.kn && !m.done) { m.k = (m.k || 0) + 1; if (m.k >= m.kn) completeMission(); }
        checkLevelUp();
    }
    updateHUD();
}

function checkLevelUp() {
    if (P.xp >= P.lv * 80) { P.xp -= P.lv * 80; P.lv++; P.mhp += 15; P.hp = P.mhp; notify('LEVEL UP!', 'Level ' + P.lv); }
}

// === INTERACT ===
function tryInteract() {
    if (P.inVehicle) { exitVehicle(); return; }
    // Check vehicles
    for (var i = 0; i < vehicles.length; i++) {
        var v = vehicles[i];
        if (Math.abs(P.x - v.x) < v.w) { enterVehicle(v); return; }
    }
    // Check NPCs
    for (var j = 0; j < npcs.length; j++) {
        var n = npcs[j];
        if (Math.abs(P.x - n.x) < 60) { openDlg(n); return; }
    }
}

function enterVehicle(v) { P.inVehicle = true; P.vehicleRef = v; P.y = v.y - 20; msg('🚗 Driving! A/D to steer, E to exit'); }
function exitVehicle() { P.inVehicle = false; P.vehicleRef = null; P.vy = 0; P.grounded = true; msg('Exited vehicle'); }

// === DIALOGUE ===
function openDlg(npc) {
    dlgOpen = true;
    var box = document.getElementById('dialogue-box');
    box.style.display = 'block';
    document.getElementById('dlg-portrait').textContent = npc.portrait;
    document.getElementById('dlg-name').textContent = npc.name;
    document.getElementById('dlg-text').textContent = npc.lines[Math.floor(Math.random() * npc.lines.length)];
    // Complete mission
    var m = missions[curMission];
    if (m && m.npc === npc.name && !m.done) completeMission();
}
function closeDlg() { dlgOpen = false; document.getElementById('dialogue-box').style.display = 'none'; }

// === MISSIONS ===
function completeMission() {
    var m = missions[curMission]; if (!m || m.done) return;
    m.done = true; P.xp += 50; P.money += 200;
    notify('MISSION COMPLETE', m.t);
    curMission++;
    checkLevelUp(); updateHUD(); updateQuest();

    // Check if next mission is the boss
    var next = missions[curMission];
    if (next && next.boss && !bossActive) {
        setTimeout(function() {
            spawnBoss();
        }, 1500);
    }
}

// === FINAL BOSS ===
function spawnBoss() {
    bossActive = true;
    boss = {
        x: 5600, y: H - 80 - 90,
        w: 60, h: 90,
        hp: 3000, mhp: 3000,
        phase: 1, // 1, 2, 3 (gets harder)
        facing: -1,
        state: 'idle',
        atkCd: 0,
        atkType: 'none',
        dashCd: 0,
        specialCd: 0,
        hitFlash: 0,
        dead: false,
        deathTimer: 0,
        color: '#440044',
    };
    notify('⚠️ THE MESH MASTER AWAITS', 'Head to the arena (far east). Defeat him.');
    msg('The final battle... go east!');
    updateQuest();
}

function updateBoss() {
    if (!boss || boss.dead) return;
    var b = boss;
    var dist = Math.abs(P.x - b.x);
    if (b.hitFlash > 0) b.hitFlash -= dt;

    // Phase transitions
    if (b.hp < b.mhp * 0.6 && b.phase === 1) {
        b.phase = 2;
        notify('MESH MASTER', '"You think you can take MY power?!"');
        msg('Phase 2 - He gets faster!');
    }
    if (b.hp < b.mhp * 0.25 && b.phase === 2) {
        b.phase = 3;
        notify('MESH MASTER', '"I WILL DESTROY YOU!"');
        msg('Phase 3 - FINAL STAND!');
    }

    // AI
    if (dist > 600) { b.state = 'idle'; return; } // Too far, wait

    b.facing = P.x > b.x ? 1 : -1;
    var phaseSpeed = b.phase === 1 ? 180 : b.phase === 2 ? 280 : 380;

    if (dist > 80) {
        // Approach
        b.x += b.facing * phaseSpeed * dt;
        b.state = 'chase';
    }

    // Attacks
    if (b.atkCd <= 0 && dist < 120) {
        var roll = Math.random();
        if (roll < 0.4) {
            // Melee swipe
            b.atkType = 'swipe';
            b.atkCd = b.phase === 3 ? 0.6 : b.phase === 2 ? 0.9 : 1.2;
            if (dist < 80 && !P.dashing) {
                var dmg = b.phase === 3 ? 35 : b.phase === 2 ? 25 : 18;
                P.hp -= dmg;
                spawnHitParticles(P.x, P.y + 20, '#ff00ff');
                msg('-' + dmg + ' HP!');
                if (P.hp <= 0) P.hp = 1; // Mesh keeps you alive (barely)
            }
            spawnBossSlash(b);
        } else if (roll < 0.7) {
            // Dash attack
            b.atkType = 'dash';
            b.atkCd = 1.5;
            b.x += b.facing * 200;
            if (Math.abs(P.x - b.x) < 50 && !P.dashing) {
                P.hp -= 30;
                spawnHitParticles(P.x, P.y + 20, '#ff00ff');
            }
            spawnDashParticlesBoss(b);
        } else if (b.phase >= 2) {
            // Projectile barrage (phase 2+)
            b.atkType = 'barrage';
            b.atkCd = 2.0;
            for (var i = 0; i < (b.phase === 3 ? 5 : 3); i++) {
                (function(delay) {
                    setTimeout(function() {
                        if (boss && !boss.dead) {
                            projectiles.push({ x: b.x + b.facing * 30, y: b.y + 30 + (Math.random()-0.5)*30, vx: b.facing * 600, dmg: 15, life: 2, color: '#ff00ff', fromBoss: true });
                        }
                    }, delay * 150);
                })(i);
            }
        }
    }
    if (b.atkCd > 0) b.atkCd -= dt;
}

function hitBoss(dmg) {
    if (!boss || boss.dead) return;
    boss.hp -= dmg;
    boss.hitFlash = 0.1;
    boss.x += P.facing * 8; // Small knockback
    spawnHitParticles(boss.x, boss.y + 30, '#ff44ff');
    combo++; comboTimer = 2;
    updateCombo();

    if (boss.hp <= 0) {
        bossDeath();
    }
    updateHUD();
}

function bossDeath() {
    boss.dead = true;
    boss.deathTimer = 4;
    bossDefeated = true;

    // Huge explosion particles
    for (var i = 0; i < 60; i++) {
        particles.push({
            x: boss.x + (Math.random()-0.5)*40,
            y: boss.y + (Math.random()-0.5)*60 + 30,
            vx: (Math.random()-0.5) * 600,
            vy: -Math.random() * 500 - 100,
            life: 1.0 + Math.random() * 0.5,
            color: randomFrom(['#ff00ff','#f0c040','#ff4444','#ffffff','#aa00ff']),
            size: 6 + Math.random() * 10
        });
    }

    notify('⚡ MESH MASTER DEFEATED ⚡', '"No... the Mesh... it belongs to YOU now..."');

    setTimeout(function() {
        notify('🏆 YOU WIN! 🏆', 'The Quest for the Mesh is complete. You rule EVERYTHING.');
        msg('THE END. You are the true Mesh Master.');
        // Complete final mission
        var m = missions[curMission];
        if (m && m.boss) { m.done = true; m.k = 1; curMission++; updateQuest(); }
    }, 3000);
}

function spawnBossSlash(b) {
    for (var i = 0; i < 8; i++) {
        particles.push({ x: b.x + b.facing * 40 + (Math.random()-0.5)*30, y: b.y + 20 + (Math.random()-0.5)*50, vx: b.facing * (100 + Math.random()*200), vy: (Math.random()-0.5)*150, life: 0.25, color: '#ff00ff', size: 6 + Math.random()*8 });
    }
}

function spawnDashParticlesBoss(b) {
    for (var i = 0; i < 12; i++) {
        particles.push({ x: b.x - b.facing * (i * 10), y: b.y + 30 + (Math.random()-0.5)*20, vx: -b.facing * (50 + Math.random()*100), vy: (Math.random()-0.5)*40, life: 0.3, color: '#aa00ff', size: 4 + Math.random()*5 });
    }
}

function drawBoss() {
    if (!boss || (boss.dead && boss.deathTimer <= 0)) return;
    var b = boss;

    if (boss.dead) {
        // Death animation - flicker and fade
        boss.deathTimer -= dt;
        ctx.globalAlpha = boss.deathTimer / 4;
        if (Math.floor(time * 20) % 2 === 0) { ctx.globalAlpha *= 0.3; }
    }

    var flash = b.hitFlash > 0;

    // Shadow
    ctx.fillStyle = 'rgba(100,0,100,0.3)';
    ctx.fillRect(b.x - 35, b.y + b.h - 5, 70, 8);

    // Body (big, menacing)
    ctx.fillStyle = flash ? '#ffffff' : b.phase === 3 ? '#660066' : b.phase === 2 ? '#550044' : '#440033';
    ctx.fillRect(b.x - b.w/2, b.y, b.w, b.h);

    // Shoulder armor
    ctx.fillStyle = flash ? '#ffffff' : '#880088';
    ctx.fillRect(b.x - b.w/2 - 8, b.y + 10, 16, 20);
    ctx.fillRect(b.x + b.w/2 - 8, b.y + 10, 16, 20);

    // Head
    ctx.fillStyle = flash ? '#ffffff' : '#aa7766';
    ctx.beginPath(); ctx.arc(b.x, b.y + 14, 16, 0, Math.PI * 2); ctx.fill();

    // Crown / helmet
    ctx.fillStyle = flash ? '#ffffff' : '#f0c040';
    ctx.beginPath();
    ctx.moveTo(b.x - 14, b.y + 6);
    ctx.lineTo(b.x - 10, b.y - 10);
    ctx.lineTo(b.x - 4, b.y + 2);
    ctx.lineTo(b.x, b.y - 14);
    ctx.lineTo(b.x + 4, b.y + 2);
    ctx.lineTo(b.x + 10, b.y - 10);
    ctx.lineTo(b.x + 14, b.y + 6);
    ctx.closePath(); ctx.fill();

    // Eyes (glowing)
    ctx.fillStyle = b.phase === 3 ? '#ff0000' : '#ff00ff';
    ctx.shadowBlur = 10;
    ctx.shadowColor = ctx.fillStyle;
    ctx.fillRect(b.x - 7, b.y + 12, 5, 6);
    ctx.fillRect(b.x + 2, b.y + 12, 5, 6);
    ctx.shadowBlur = 0;

    // Weapon (giant blade)
    ctx.save();
    ctx.translate(b.x + b.facing * 35, b.y + 40);
    ctx.rotate(b.facing * -0.3 + Math.sin(time * 3) * 0.15);
    ctx.fillStyle = flash ? '#ffffff' : '#cc44ff';
    ctx.shadowBlur = 8; ctx.shadowColor = '#cc44ff';
    ctx.fillRect(-3, -50, 6, 60);
    ctx.fillStyle = '#f0c040';
    ctx.fillRect(-5, 5, 10, 6); // hilt
    ctx.shadowBlur = 0;
    ctx.restore();

    // Aura (phase 2+)
    if (b.phase >= 2 && !boss.dead) {
        ctx.strokeStyle = b.phase === 3 ? 'rgba(255,0,0,0.3)' : 'rgba(200,0,255,0.2)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y + b.h/2, 50 + Math.sin(time * 4) * 10, 0, Math.PI * 2);
        ctx.stroke();
    }

    // HP bar (big, centered)
    if (!boss.dead) {
        var barW = 120, barH = 8;
        var barX = b.x - barW/2, barY = b.y - 25;
        ctx.fillStyle = '#222'; ctx.fillRect(barX, barY, barW, barH);
        var hpColor = b.phase === 3 ? '#ff0000' : b.phase === 2 ? '#ff44ff' : '#cc44ff';
        ctx.fillStyle = hpColor; ctx.fillRect(barX, barY, barW * (b.hp / b.mhp), barH);
        ctx.strokeStyle = '#666'; ctx.lineWidth = 1; ctx.strokeRect(barX, barY, barW, barH);
        // Name
        ctx.fillStyle = '#f0c040'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('THE MESH MASTER', b.x, barY - 6);
        ctx.fillStyle = '#ccc'; ctx.font = '9px sans-serif';
        ctx.fillText('Phase ' + b.phase + '/3', b.x, barY - 16);
    }

    ctx.globalAlpha = 1;
}

// === PARTICLES & FX ===
function spawnHitParticles(x, y, color) { for (var i = 0; i < 6; i++) particles.push({ x: x, y: y, vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 200, life: 0.4, color: color, size: 3 + Math.random() * 4 }); }
function spawnDeathParticles(x, y, color) { for (var i = 0; i < 15; i++) particles.push({ x: x, y: y, vx: (Math.random() - 0.5) * 400, vy: -Math.random() * 300 - 100, life: 0.6, color: color, size: 4 + Math.random() * 6 }); }
function spawnDashParticles() { for (var i = 0; i < 8; i++) particles.push({ x: P.x - P.facing * 10, y: P.y + 20 + Math.random() * 30, vx: -P.facing * (100 + Math.random() * 100), vy: (Math.random() - 0.5) * 60, life: 0.3, color: '#88ccff', size: 3 + Math.random() * 3 }); }
function spawnSlash(x, y, color) { for (var i = 0; i < 4; i++) particles.push({ x: x + (Math.random()-0.5)*20, y: y + (Math.random()-0.5)*30, vx: P.facing * (50 + Math.random() * 80), vy: (Math.random()-0.5)*100, life: 0.2, color: color, size: 6 + Math.random() * 8 }); }
function spawnMuzzleFlash(x, y) { for (var i = 0; i < 3; i++) particles.push({ x: x, y: y, vx: P.facing * (200 + Math.random()*100), vy: (Math.random()-0.5)*60, life: 0.1, color: '#ffff88', size: 4 + Math.random()*4 }); }
function spawnSpecialFX(x, y) { for (var i = 0; i < 20; i++) { var a = (i/20)*Math.PI*2; particles.push({ x: x, y: y, vx: Math.cos(a)*300, vy: Math.sin(a)*300 - 100, life: 0.5, color: '#f0c040', size: 5+Math.random()*5 }); } }

function spawnPortalFX(x, y, color) {
    for (var i = 0; i < 30; i++) {
        var a = (i/30)*Math.PI*2;
        particles.push({ x: x, y: y, vx: Math.cos(a)*250 + (Math.random()-0.5)*100, vy: Math.sin(a)*250 - 150, life: 0.8, color: color, size: 5+Math.random()*7 });
    }
    for (var j = 0; j < 10; j++) {
        particles.push({ x: x + (Math.random()-0.5)*80, y: y + (Math.random()-0.5)*80, vx: 0, vy: -50, life: 0.6, color: '#ffffff', size: 8+Math.random()*10 });
    }
}

// === PORTAL ARENA SYSTEM ===
var arenaActive = false;
var arenaTimer = 0;
var arenaKills = 0;
var arenaKillTarget = 0;
var arenaBiome = '';
var arenaPortalRef = null;
var arenaEnemies = [];

function enterPortalArena(portal) {
    arenaActive = true;
    arenaBiome = portal.biome;
    arenaPortalRef = portal;
    arenaKills = 0;

    // Each portal is harder
    var configs = {
        'void': { killTarget: 6, enemyHp: 80, enemyDmg: 12, enemySpeed: 150, types: ['ninja','ninja','thug'] },
        'desert': { killTarget: 8, enemyHp: 100, enemyDmg: 15, enemySpeed: 180, types: ['heavy','thug','ninja'] },
        'crystal': { killTarget: 10, enemyHp: 130, enemyDmg: 18, enemySpeed: 200, types: ['ninja','heavy','heavy'] },
        'abyss': { killTarget: 14, enemyHp: 160, enemyDmg: 22, enemySpeed: 240, types: ['heavy','ninja','heavy','ninja'] },
    };
    var cfg = configs[arenaBiome] || configs['void'];
    arenaKillTarget = cfg.killTarget;

    // Spawn arena enemies around player
    arenaEnemies = [];
    for (var i = 0; i < cfg.killTarget; i++) {
        var side = (i % 2 === 0) ? 1 : -1;
        var dist = 150 + (i * 60);
        var type = cfg.types[i % cfg.types.length];
        var e = makeEnemy(P.x + side * dist, type);
        e.userData = { hp: cfg.enemyHp, d: cfg.enemyDmg, sp: cfg.enemySpeed, ag: 400, ar: 2.5, cd: 0, st: 'chase', ox: P.x + side * dist, oz: 0, pa: 0, dead: false };
        e.hp = cfg.enemyHp;
        e.mhp = cfg.enemyHp;
        e.speed = cfg.enemySpeed;
        e.dmg = cfg.enemyDmg;
        e.state = 'chase';
        e.aggroRange = 400;
        enemies.push(e);
        arenaEnemies.push(e);
    }

    var biomeNames = { void: '🌀 THE VOID', desert: '🏜️ CURSED DESERT', crystal: '💎 CRYSTAL CAVES', abyss: '🕳️ INFINITE ABYSS' };
    notify('⚡ TRANSPORTED! ⚡', biomeNames[arenaBiome] + ' — Defeat ' + arenaKillTarget + ' enemies!');
    msg('Kill all arena enemies to absorb the power!');
    spawnPortalFX(P.x, P.y + 20, portal.color);
}

function updateArena() {
    if (!arenaActive) return;
    // Count dead arena enemies
    var dead = 0;
    arenaEnemies.forEach(function(e) { if (e.dead) dead++; });
    arenaKills = dead;

    if (arenaKills >= arenaKillTarget) {
        // Arena complete!
        arenaActive = false;
        cursedEnergy += 50;
        if (arenaBiome === 'desert' || arenaBiome === 'abyss') domainExpansions++;
        var reward = (arenaBiome === 'desert' || arenaBiome === 'abyss') ? 'DOMAIN EXPANSION UNLOCKED!' : 'CURSED ENERGY +50!';
        notify('✅ ARENA CLEARED!', reward + ' CE: ' + cursedEnergy);
        msg('Arena complete! Power absorbed. ' + reward);
        P.money += 500;
        P.xp += 100;
        checkLevelUp();
        spawnPortalFX(P.x, P.y + 20, arenaPortalRef.color);
        completeMission();
        updateHUD();
    }
}

function spawnJewelFX(x, y, color) {
    for (var i = 0; i < 20; i++) {
        particles.push({ x: x, y: y, vx: (Math.random()-0.5)*300, vy: -Math.random()*400 - 100, life: 0.7, color: color, size: 4+Math.random()*6 });
    }
    for (var j = 0; j < 8; j++) {
        particles.push({ x: x + (Math.random()-0.5)*30, y: y + (Math.random()-0.5)*30, vx: (Math.random()-0.5)*50, vy: -Math.random()*100, life: 1.0, color: '#ffffff', size: 3+Math.random()*4 });
    }
}

// === DRAW ===
function draw() {
    ctx.fillStyle = '#0a0a14';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(-cam.x, -cam.y);

    // Sky gradient
    var skyGrad = ctx.createLinearGradient(0, cam.y, 0, cam.y + H);
    skyGrad.addColorStop(0, '#0a0a1a');
    skyGrad.addColorStop(0.6, '#1a1030');
    skyGrad.addColorStop(1, '#0f1a2a');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(cam.x, cam.y, W, H);

    // Stars
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    for (var s = 0; s < 50; s++) {
        var sx = ((s * 137 + 50) % WORLD_W) * 0.8 + cam.x * 0.1;
        var sy = (s * 73 % 300) + cam.y * 0.05;
        ctx.fillRect(sx, sy, 1.5, 1.5);
    }

    // Moon
    ctx.fillStyle = '#ddeeff';
    ctx.beginPath(); ctx.arc(cam.x + W * 0.8, cam.y + 80, 30, 0, Math.PI * 2); ctx.fill();

    // Buildings (parallax bg)
    buildings.forEach(function(b) {
        var bx = b.x * 0.7 + cam.x * 0.3;
        ctx.fillStyle = b.color;
        ctx.fillRect(bx, b.y, b.w, b.h);
        // Windows
        ctx.fillStyle = 'rgba(255,255,200,0.3)';
        for (var wy = b.y + 15; wy < b.y + b.h - 10; wy += 20) {
            for (var wx = bx + 8; wx < bx + b.w - 8; wx += 14) {
                if (Math.random() > 0.3) ctx.fillRect(wx, wy, 6, 8);
            }
        }
    });

    // Platforms
    platforms.forEach(function(pl) {
        ctx.fillStyle = pl.color;
        ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
        // Top line
        ctx.fillStyle = '#444';
        ctx.fillRect(pl.x, pl.y, pl.w, 2);
    });

    // Portals
    portals.forEach(function(portal) {
        if (!portal.active) return;
        // Only show if current mission requires this portal
        var m = missions[curMission];
        var isRelevant = m && m.portal !== undefined && m.portal === portal.id;
        if (!isRelevant) return;
        // Glow
        ctx.shadowBlur = 20;
        ctx.shadowColor = portal.color;
        // Portal body
        ctx.fillStyle = portal.color;
        ctx.globalAlpha = 0.3 + Math.sin(time * 3) * 0.15;
        ctx.fillRect(portal.x - portal.w/2, portal.y, portal.w, portal.h);
        ctx.globalAlpha = 1;
        // Border frame
        ctx.strokeStyle = portal.color;
        ctx.lineWidth = 3;
        ctx.strokeRect(portal.x - portal.w/2, portal.y, portal.w, portal.h);
        // Swirl particles inside
        for (var pi = 0; pi < 4; pi++) {
            var pa = time * 3 + pi * 1.57;
            var ppx = portal.x + Math.cos(pa) * 12;
            var ppy = portal.y + portal.h/2 + Math.sin(pa) * 25;
            ctx.fillStyle = portal.color;
            ctx.beginPath(); ctx.arc(ppx, ppy, 3, 0, Math.PI*2); ctx.fill();
        }
        ctx.shadowBlur = 0;
        // Label
        ctx.fillStyle = '#fff'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(portal.name, portal.x, portal.y - 8);
        ctx.fillText('[Walk in]', portal.x, portal.y - 18);
    });

    // Jewels
    jewels.forEach(function(jewel) {
        if (jewel.collected) return;
        // Only show if current mission requires this jewel
        var m = missions[curMission];
        var isRelevant = m && m.jewel !== undefined && m.jewel === jewel.id;
        if (!isRelevant) return;
        var jy = jewel.y + Math.sin(time * 2 + jewel.x) * 8;
        // Glow
        ctx.shadowBlur = 15;
        ctx.shadowColor = jewel.color;
        // Diamond shape
        ctx.fillStyle = jewel.color;
        ctx.beginPath();
        ctx.moveTo(jewel.x, jy - 14);
        ctx.lineTo(jewel.x + 10, jy);
        ctx.lineTo(jewel.x, jy + 14);
        ctx.lineTo(jewel.x - 10, jy);
        ctx.closePath();
        ctx.fill();
        // Inner shine
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.5 + Math.sin(time * 4) * 0.3;
        ctx.beginPath();
        ctx.moveTo(jewel.x, jy - 7);
        ctx.lineTo(jewel.x + 5, jy);
        ctx.lineTo(jewel.x, jy + 7);
        ctx.lineTo(jewel.x - 5, jy);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
        // Label
        ctx.fillStyle = jewel.color; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('💎 ' + jewel.name, jewel.x, jy - 20);
    });

    // Vehicles
    vehicles.forEach(function(v) { drawVehicle(v); });

    // NPCs
    npcs.forEach(function(n) { drawNPC(n); });

    // Enemies
    enemies.forEach(function(e) { if (!e.dead) drawEnemy(e); });

    // Boss
    if (bossActive) drawBoss();

    // Projectiles
    ctx.shadowBlur = 8;
    projectiles.forEach(function(p) {
        ctx.shadowColor = p.color;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 4, p.y - 2, 8, 4);
    });
    ctx.shadowBlur = 0;

    // Player
    drawPlayer();

    // Particles
    particles.forEach(function(pt) {
        ctx.globalAlpha = pt.life * 2;
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size/2, pt.y - pt.size/2, pt.size, pt.size);
    });
    ctx.globalAlpha = 1;

    ctx.restore();

    // Domain expansion screen overlay
    if (domainActive) {
        ctx.fillStyle = domainExpansions >= 2 ? 'rgba(240,192,64,0.08)' : 'rgba(255,34,68,0.08)';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = domainExpansions >= 2 ? 'rgba(240,192,64,0.4)' : 'rgba(255,34,68,0.4)';
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 10, W - 20, H - 20);
        ctx.fillStyle = domainExpansions >= 2 ? '#f0c040' : '#ff2244';
        ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
        ctx.globalAlpha = 0.5 + Math.sin(time * 6) * 0.3;
        ctx.fillText(domainExpansions >= 2 ? '⚡ INFINITE ABYSS ⚡' : '🌀 VOID GATE 🌀', W/2, 50);
        ctx.globalAlpha = 1;
    }

    // Arena biome overlay
    if (arenaActive) {
        var biomeColors = { void: 'rgba(100,0,200,0.06)', desert: 'rgba(200,150,50,0.08)', crystal: 'rgba(50,150,255,0.06)', abyss: 'rgba(0,0,0,0.1)' };
        var biomeBorders = { void: 'rgba(150,50,255,0.4)', desert: 'rgba(255,180,50,0.4)', crystal: 'rgba(80,180,255,0.4)', abyss: 'rgba(240,192,64,0.5)' };
        ctx.fillStyle = biomeColors[arenaBiome] || 'rgba(0,0,0,0.05)';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = biomeBorders[arenaBiome] || '#fff';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 5]);
        ctx.strokeRect(6, 6, W - 12, H - 12);
        ctx.setLineDash([]);
        // Arena HUD
        ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
        var biomeLabels = { void: '🌀 THE VOID', desert: '🏜️ CURSED DESERT', crystal: '💎 CRYSTAL CAVES', abyss: '🕳️ INFINITE ABYSS' };
        ctx.fillText(biomeLabels[arenaBiome] || 'ARENA', W/2, 30);
        ctx.font = '12px sans-serif'; ctx.fillStyle = '#f0c040';
        ctx.fillText('Enemies: ' + arenaKills + ' / ' + arenaKillTarget, W/2, 50);
    }
}

function drawPlayer() {
    var px = P.x - P.w/2, py = P.y;

    // Mesh glow
    if (P.hasMesh) {
        ctx.shadowBlur = 15 + P.meshGlow * 10;
        ctx.shadowColor = '#f0c040';
    }

    // Body
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(px + 6, py + 18, 20, 26); // torso

    // Head
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath(); ctx.arc(P.x, py + 12, 10, 0, Math.PI * 2); ctx.fill();

    // Hair (anime spiky)
    ctx.fillStyle = '#1a1a3a';
    ctx.beginPath();
    ctx.moveTo(P.x - 10, py + 10);
    ctx.lineTo(P.x - 6, py - 4);
    ctx.lineTo(P.x - 2, py + 5);
    ctx.lineTo(P.x + 3, py - 6);
    ctx.lineTo(P.x + 7, py + 4);
    ctx.lineTo(P.x + 11, py - 2);
    ctx.lineTo(P.x + 12, py + 10);
    ctx.closePath(); ctx.fill();

    // Eyes (anime style)
    ctx.fillStyle = '#44ccff';
    ctx.fillRect(P.x + P.facing * 3 - 2, py + 10, 4, 5);
    ctx.fillStyle = '#fff';
    ctx.fillRect(P.x + P.facing * 3 - 1, py + 10, 2, 2);

    // Legs
    ctx.fillStyle = '#2a2a4a';
    ctx.fillRect(px + 8, py + 44, 7, 12);
    ctx.fillRect(px + 17, py + 44, 7, 12);

    // Weapon in hand
    if (P.attacking) {
        ctx.save();
        ctx.translate(P.x + P.facing * 20, py + 25);
        ctx.rotate(P.facing * -0.8 + Math.sin(time * 30) * 0.3);
        ctx.fillStyle = weapons[P.weapon].color;
        ctx.fillRect(-2, -20, 4, 40);
        ctx.restore();
    } else {
        ctx.fillStyle = weapons[P.weapon].color;
        ctx.fillRect(P.x + P.facing * 16, py + 20, 3 * P.facing, 20);
    }

    ctx.shadowBlur = 0;
}

function drawEnemy(e) {
    var flash = e.hitFlash > 0;
    // Body
    ctx.fillStyle = flash ? '#ffffff' : e.color;
    ctx.fillRect(e.x - e.w/2, e.y, e.w, e.h);
    // Head
    ctx.fillStyle = flash ? '#ffffff' : '#9a7050';
    ctx.beginPath(); ctx.arc(e.x, e.y + 8, 8, 0, Math.PI * 2); ctx.fill();
    // Eyes (red for aggro)
    ctx.fillStyle = e.state === 'chase' ? '#ff4444' : '#666';
    ctx.fillRect(e.x + e.facing * 3 - 2, e.y + 7, 3, 3);
    // HP bar
    if (e.hp < e.mhp) {
        ctx.fillStyle = '#333'; ctx.fillRect(e.x - 15, e.y - 8, 30, 4);
        ctx.fillStyle = '#ff4444'; ctx.fillRect(e.x - 15, e.y - 8, 30 * (e.hp / e.mhp), 4);
    }
    // Type indicator
    if (e.type === 'ninja') { ctx.fillStyle = '#6644aa'; ctx.fillRect(e.x - 4, e.y + 2, 8, 3); }
    if (e.type === 'heavy') { ctx.fillStyle = '#886644'; ctx.fillRect(e.x - e.w/2 - 3, e.y + 15, 6, 20); }
}

function drawVehicle(v) {
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(v.x - v.w/2 + 5, v.y + v.h - 2, v.w - 10, 4);
    // Body
    ctx.fillStyle = v.color;
    ctx.fillRect(v.x - v.w/2, v.y + 8, v.w, v.h - 8);
    // Roof
    ctx.fillStyle = shadeColor(v.color, -30);
    ctx.fillRect(v.x - v.w/3, v.y, v.w * 0.5, 12);
    // Windshield
    ctx.fillStyle = 'rgba(100,180,255,0.5)';
    ctx.fillRect(v.x - v.w/3 + 2, v.y + 2, 12, 8);
    // Wheels
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(v.x - v.w/3, v.y + v.h, 7, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(v.x + v.w/3, v.y + v.h, 7, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#666';
    ctx.beginPath(); ctx.arc(v.x - v.w/3, v.y + v.h, 4, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(v.x + v.w/3, v.y + v.h, 4, 0, Math.PI*2); ctx.fill();
    // Label
    if (Math.abs(P.x - v.x) < v.w) {
        ctx.fillStyle = '#f0c040'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('[E] ' + (v.type === 'lambo' ? 'Lamborghini' : 'Sports Car'), v.x, v.y - 10);
    }
}

function drawNPC(n) {
    // Body
    ctx.fillStyle = n.color;
    ctx.fillRect(n.x - 12, n.y + 16, 24, 30);
    // Head
    ctx.fillStyle = '#dda870';
    ctx.beginPath(); ctx.arc(n.x, n.y + 10, 10, 0, Math.PI*2); ctx.fill();
    // Name
    ctx.fillStyle = '#f0c040'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(n.name, n.x, n.y - 5);
    // Interact hint
    if (Math.abs(P.x - n.x) < 60) {
        ctx.fillStyle = '#fff'; ctx.font = '9px sans-serif';
        ctx.fillText('[E] Talk', n.x, n.y - 16);
    }
}

// === HUD ===
function updateHUD() {
    document.getElementById('hp-bar').style.width = (P.hp / P.mhp * 100) + '%';
    document.getElementById('sp-bar').style.width = (P.sp / P.msp * 100) + '%';
    var w = weapons[P.weapon];
    var ammoStr = w.ammo !== undefined ? ' [' + w.ammo + ']' : '';
    var ceStr = cursedEnergy > 0 ? ' | CE:' + cursedEnergy : '';
    var jStr = jewelsCollected > 0 ? ' | 💎' + jewelsCollected + '/3' : '';
    var dStr = domainExpansions > 0 ? ' | 🌀' + domainExpansions : '';
    document.getElementById('hud-info').textContent = 'Lv.' + P.lv + ' | $' + P.money + ' | ' + w.icon + ' ' + w.name + ammoStr + ceStr + jStr + dStr;
}
function updateQuest() {
    var m = missions[curMission];
    var actNames = { 1: 'ACT 1: THE AWAKENING', 2: 'ACT 2: THE CURSED DESERT', 3: 'ACT 3: CRYSTAL CAVES', 4: 'ACT 4: INFINITE ABYSS', 5: 'ACT 5: FINAL BATTLE' };
    if (m) {
        var actLabel = actNames[m.act] || '';
        document.getElementById('quest-box').innerHTML = '<span style="color:#888;font-size:8px">' + actLabel + '</span><br><b style="color:#f0c040">' + m.t + '</b><br>' + m.d + '<br><span style="color:#666;font-size:9px">' + (curMission + 1) + '/' + missions.length + '</span>';
    } else {
        document.getElementById('quest-box').innerHTML = '<b style="color:#4f4">ALL COMPLETE - YOU WIN</b>';
    }
}
function updateCombo() {
    var el = document.getElementById('combo-counter');
    if (combo > 1) { el.textContent = combo + 'x COMBO'; el.style.opacity = '1'; }
    else { el.style.opacity = '0'; }
}
function msg(t) { var d = document.createElement('div'); d.className = 'mg'; d.textContent = t; document.getElementById('msgs').appendChild(d); setTimeout(function() { d.remove(); }, 2500); }
function notify(h, p) { var n = document.getElementById('notif'); n.querySelector('h2').textContent = h; n.querySelector('p').textContent = p; n.style.display = 'block'; setTimeout(function() { n.style.display = 'none'; }, 2500); }

// === SHOP ===
function toggleShop() {
    shopOpen = !shopOpen;
    var el = document.getElementById('shop-panel');
    if (shopOpen) { renderShop(); el.style.display = 'block'; }
    else el.style.display = 'none';
}
function renderShop() {
    var html = '<h2>🏪 SHOP</h2><p class="shop-cash">$' + P.money + '</p>';
    shopItems.forEach(function(item, i) {
        html += '<div class="shop-item" onclick="Game.buy(' + i + ')"><div><div class="si-name">' + item.name + '</div><div class="si-desc">' + item.desc + '</div></div><div class="si-price">$' + item.price + '</div></div>';
    });
    html += '<div class="shop-close" onclick="Game.toggleShop()">[ Close - B ]</div>';
    document.getElementById('shop-panel').innerHTML = html;
}
function buy(i) {
    var item = shopItems[i];
    if (P.money < item.price) { msg("Can't afford!"); return; }
    P.money -= item.price;
    item.fn();
    msg(item.name + ' purchased!');
    updateHUD(); renderShop();
}

// === UTILS ===
function randomFrom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function shadeColor(color, amt) { var c = parseInt(color.replace('#',''), 16); var r = Math.max(0, Math.min(255, (c >> 16) + amt)); var g = Math.max(0, Math.min(255, ((c >> 8) & 0xff) + amt)); var b = Math.max(0, Math.min(255, (c & 0xff) + amt)); return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0'); }

// === LOOP ===
function loop() {
    var now = performance.now();
    dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    time += dt;

    update();
    draw();
    updateHUD();
    requestAnimationFrame(loop);
}

// === PUBLIC ===
init();
updateQuest();

return { start: start, toggleShop: toggleShop, buy: buy };

})();
