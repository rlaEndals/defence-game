/* --- 1. 게임 데이터 및 설정 --- */
// 이미지 URL은 플레이스홀더 서비스를 사용합니다. (실제 이미지 파일이 있다면 경로를 바꾸세요)
const UNIT_TYPES = [
    { typeId: 0, name: "궁수", tier: "Common", color: "#3498db", range: 150, damage: 20, speed: 1000, cost: 30, imgUrl: "/images/archor.png" },
    { typeId: 1, name: "법사", tier: "Rare", color: "#9b59b6", range: 10000, damage: 40000, speed: 15, cost: 1, imgUrl: "/images/mage.png" },
    { typeId: 2, name: "대포", tier: "Common", color: "#e74c3c", range: 200, damage: 15, speed: 2000, cost: 40, imgUrl: "/images/cannon.png" },
    { typeId: 3, name: "기사", tier: "Epic", color: "#f1c40f", range: 80, damage: 50, speed: 800, cost: 60, imgUrl: "/images/knight.png" },
    { typeId: 4, name: "저격수", tier: "Rare", color: "#2ecc71", range: 3000, damage: 1000, speed: 100, cost: 100, imgUrl: "/images/sniper.png" },
    { typeId: 5, name: "고죠", tier: "Legendary", color: "#ffffff", range: 3000, damage: 1000, speed: 100, cost: 100, imgUrl: "/images/gojo.png" },
    { typeId: 6, name: "프레야", tier: "Epic", color: "#ffffff", range: 3000, damage: 1000, speed: 100, cost: 100, imgUrl: "/images/preya.png" }
];

const BULLET_CONFIGS = [
    { typeId: 0, color: "#f39c12", size: 5, speed: 10, effect: "arrow" },   // 궁수: 노란색 화살 느낌
    { typeId: 1, color: "#9b59b6", size: 8, speed: 7, effect: "magic" },    // 법사: 보라색 마법구
    { typeId: 2, color: "#34495e", size: 10, speed: 6, effect: "cannon" },  // 대포: 무거운 포탄
    { typeId: 3, color: "#e67e22", size: 6, speed: 12, effect: "slash" },   // 기사: 주황색 검기
    { typeId: 4, color: "#2ecc71", size: 4, speed: 20, effect: "snipe" },   // 저격수: 빠른 초록색 탄환
    { typeId: 5, color: "#74b9ff", size: 12, speed: 15, effect: "plasma" }, // 고죠: 푸른 플라즈마
    { typeId: 6, color: "#ff7675", size: 9, speed: 9, effect: "fire" }      // 프레야: 붉은 화염
];

let damageTexts = [];
let currentStage = 1;
let enemiesToSpawn = 0; // 이번 스테이지에 남은 적 수
let spawnInterval = 1000; // 적 생성 간격 (ms)
let lastSpawnTime = 0;

// 게임 상태 (LocalStorage 저장 대상)
let playerData = {
    gold: 500,       // 시작 골드 (뽑기용)
    inventory: [],   // 보유한 유닛 목록
    squad: []        // 전투에 나갈 유닛 (인덱스 저장)
};

// 캔버스 이미지 프리로딩 (깜빡임 방지)
const unitImages = {};
UNIT_TYPES.forEach(u => {
    const img = new Image();
    img.src = u.imgUrl;
    unitImages[u.typeId] = img;
});

/* --- 2. 초기화 및 저장 시스템 --- */
window.onload = () => {
    loadData();
    updateGlobalUI();
};

function saveData() {
    localStorage.setItem('tdGameData', JSON.stringify(playerData));
    updateGlobalUI();
}

function loadData() {
    const saved = localStorage.getItem('tdGameData');
    if (saved) {
        playerData = JSON.parse(saved);
    }
}

function resetGameData() {
    if(confirm("모든 데이터를 초기화하시겠습니까?")) {
        localStorage.removeItem('tdGameData');
        location.reload();
    }
}

function updateGlobalUI() {
    document.getElementById('global-gold').innerText = playerData.gold;
}

function spawnEnemy() {
    if (enemiesToSpawn <= 0) return;

    const now = Date.now();
    if (now - lastSpawnTime > spawnInterval) {
        const baseHp = 50 + (currentStage * 30); 
        const speed = 1 + (currentStage * 0.1); 
        
        // 스테이지별 보상 계산: 스테이지가 높을수록 더 많은 골드와 마나를 줌
        const goldReward = 5 + Math.floor(currentStage * 1.5); // 스테이지당 1.5배씩 증가
        const manaReward = 10 + (currentStage * 2);           // 스테이지당 2씩 추가 마나

        const hue = (currentStage * 40) % 360; 
        const stageColor = `hsl(${hue}, 70%, 60%)`;

        enemies.push({
            x: path[0].x,
            y: path[0].y,
            pathIndex: 0,
            hp: baseHp,
            maxHp: baseHp,
            speed: speed,
            reward: goldReward,    // 이 적을 죽이면 줄 골드
            manaBonus: manaReward, // 이 적을 죽이면 줄 마나
            color: stageColor,
            img: null
        });

        enemiesToSpawn--;
        lastSpawnTime = now;
        updateBattleStats(); // 적이 생성될 때마다 UI(남은 적 수) 갱신
    }
}

function startStage() {
    enemiesToSpawn = 5 + (currentStage * 2); 
    spawnInterval = Math.max(300, 1000 - (currentStage * 50));
    // alert 제거 후 로그 또는 부드러운 UI 알림으로 대체 가능
    console.log(`Stage ${currentStage} Start!`); 
    updateBattleStats();
}

function drawDamageTexts() {
    for (let i = damageTexts.length - 1; i >= 0; i--) {
        const dt = damageTexts[i];
        ctx.save();
        ctx.globalAlpha = dt.life;
        ctx.font = `bold ${16 + (1 - dt.life) * 10}px 'Pretendard'`;
        ctx.textAlign = "center";
        
        // 외곽선 (유닛 고유 색상)
        ctx.strokeStyle = dt.color;
        ctx.lineWidth = 3;
        ctx.strokeText(dt.text, dt.x, dt.y);
        
        // 본문 (흰색)
        ctx.fillStyle = "white";
        ctx.fillText(dt.text, dt.x, dt.y);
        ctx.restore();
        
        dt.y -= 1; // 위로 둥둥 떠오름
        dt.life -= 0.02; // 서서히 사라짐
        if (dt.life <= 0) damageTexts.splice(i, 1);
    }
}

/* --- 3. 화면 전환 로직 --- */
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

function goBack(screenId) {
    showScreen(screenId);
}

function goToShop() {
    showScreen('shop-screen');
    document.getElementById('gacha-result-area').innerHTML = '<div id="gacha-placeholder">?</div>';
}

function goToSquad() {
    showScreen('squad-screen');
    renderSquadManagement();
}

function goToBattle() {
    if (playerData.squad.length === 0) {
        alert("출전할 부대가 없습니다! 부대를 편성해주세요.");
        return;
    }
    showScreen('battle-screen');
    initBattle();
}

/* --- 4. 상점(Gacha) 시스템 수정 --- */
function drawUnit() {
    const COST = 100;
    if (playerData.gold < COST) {
        alert("골드가 부족합니다!");
        return;
    }

    playerData.gold -= COST;
    
    // 유닛 무작위 선택
    const randomType = UNIT_TYPES[Math.floor(Math.random() * UNIT_TYPES.length)];
    // 유닛 객체 생성 (고유 ID 부여)
    const newUnit = { 
        id: Date.now() + Math.random(), 
        typeId: randomType.typeId 
    };
    
    // 인벤토리에 추가
    playerData.inventory.push(newUnit);
    
    // [중요] 데이터 저장 및 글로벌 UI(골드) 업데이트
    saveData();

    // 결과 화면 표시
    const resultArea = document.getElementById('gacha-result-area');
    resultArea.innerHTML = `
        <div class="unit-card gacha-anim" style="width:140px; height:160px; border-color: var(--point-color); border-width: 4px;">
            <img src="${randomType.imgUrl}" style="width:80px; height:80px;">
            <div style="font-size:1.1rem; font-weight:800; color:var(--text-color);">${randomType.name}</div>
            <div class="tier-${randomType.tier}" style="font-size:0.9rem;">${randomType.tier}</div>
        </div>
    `;

    // [추가] 부대 편성 화면에 바로 반영되도록 리렌더링 호출
    // (현재 상점에 있더라도 데이터 구조를 미리 맞춰둠)
    if (document.getElementById('squad-screen').classList.contains('active')) {
        renderSquadManagement();
    }
}

/* --- 5. 부대 편성 시스템 수정 --- */
function renderSquadManagement() {
    const squadList = document.getElementById('my-squad-list');
    const invList = document.getElementById('my-inventory-list');
    const squadCount = document.getElementById('squad-count');

    if(!squadList || !invList) return; // 요소가 없을 경우 방지

    squadList.innerHTML = '';
    invList.innerHTML = '';

    // 1. 스쿼드 렌더링
    playerData.squad.forEach((unit, index) => {
        const typeInfo = UNIT_TYPES.find(t => t.typeId === unit.typeId);
        if(typeInfo) {
            const card = createUnitCard(typeInfo, () => removeFromSquad(index));
            squadList.appendChild(card);
        }
    });
    squadCount.innerText = playerData.squad.length;

    // 2. 인벤토리 렌더링 (스쿼드에 포함되지 않은 유닛만 표시)
    playerData.inventory.forEach((unit) => {
        const isInSquad = playerData.squad.some(s => s.id === unit.id);
        if (!isInSquad) {
            const typeInfo = UNIT_TYPES.find(t => t.typeId === unit.typeId);
            if(typeInfo) {
                const card = createUnitCard(typeInfo, () => addToSquad(unit));
                invList.appendChild(card);
            }
        }
    });
}

function createUnitCard(info, onClick) {
    const div = document.createElement('div');
    div.className = 'unit-card';
    div.innerHTML = `
        <img src="${info.imgUrl}">
        <div style="font-size:0.8rem; text-align:center;">${info.name}</div>
        <div class="tier-${info.tier}" style="font-size:0.7rem;">${info.tier}</div>
        <div class="cost" style="color:#00ff00; font-size:0.7rem;">MP ${info.cost}</div>
    `;
    div.onclick = onClick;
    return div;
}

function addToSquad(unit) {
    if (playerData.squad.length >= 6) {
        alert("부대는 최대 6명까지만 편성 가능합니다.");
        return;
    }
    playerData.squad.push(unit);
    saveData(); // 변경사항 즉시 저장
    renderSquadManagement();
}

function removeFromSquad(index) {
    playerData.squad.splice(index, 1);
    saveData();
    renderSquadManagement();
}

/* --- 6. 전투 시스템 (Canvas) --- */
let canvas, ctx;
let gameLoopId;
let enemies = [];
let towers = [];
let projectiles = [];
let frame = 0;
let isGameRunning = false;

// 인게임 재화 (마나)
let battleMana = 100;
let battleLife = 20;
let selectedUnitIdx = -1; // 스쿼드 내 인덱스

// 적 이동 경로
const path = [
    { x: 0, y: 100 }, { x: 700, y: 100 }, { x: 700, y: 400 },
    { x: 100, y: 400 }, { x: 100, y: 550 }
];

function initBattle() {
    canvas = document.getElementById('game-canvas');
    ctx = canvas.getContext('2d');
    
    // 변수 초기화
    enemies = [];
    towers = [];
    projectiles = [];
    battleMana = 150; // 초기 배치용 마나
    battleLife = 20;
    frame = 0;
    isGameRunning = true;
    selectedUnitIdx = -1;

    renderBattleUIBottom();
    updateBattleStats();

    // 이벤트 리스너 (클릭하여 타워 설치)
    canvas.onclick = handleCanvasClick;

    if (gameLoopId) cancelAnimationFrame(gameLoopId);
    gameLoop();
}

function endBattle() {
    isGameRunning = false;
    cancelAnimationFrame(gameLoopId);
    // 전투 종료 시 얻은 것은 이미 실시간으로 추가됨 (또는 여기서 정산 가능)
    alert("전투 종료! 획득한 골드는 저장되었습니다.");
    saveData(); // 확실하게 저장
    goBack('main-screen');
}

function handleCanvasClick(e) {
    if (selectedUnitIdx === -1) return;
    if (!isGameRunning) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // 선택된 유닛 정보 가져오기
    const unitObj = playerData.squad[selectedUnitIdx];
    const unitData = UNIT_TYPES.find(t => t.typeId === unitObj.typeId);

    // 비용 체크
    if (battleMana < unitData.cost) {
        alert("마나(Mana)가 부족합니다!");
        return;
    }

    // 설치 위치 유효성 (경로 위 설치 불가 간단 체크)
    if (y > 80 && y < 120) return; 
    if (x > 680 && y > 80 && y < 420) return;
    if (y > 380 && y < 420 && x < 720) return;

    // 타워 설치
    towers.push({
        x: x, y: y,
        typeId: unitData.typeId,
        range: unitData.range,
        damage: unitData.damage,
        speed: unitData.speed,
        lastShot: 0
    });

    battleMana -= unitData.cost;
    updateBattleStats();
    
    // 선택 해제
    selectedUnitIdx = -1;
    document.querySelectorAll('.slot').forEach(s => s.classList.remove('selected'));
}

function renderBattleUIBottom() {
    const container = document.getElementById('battle-ui-bottom');
    container.innerHTML = '';

    playerData.squad.forEach((unit, idx) => {
        const info = UNIT_TYPES.find(t => t.typeId === unit.typeId);
        const slot = document.createElement('div');
        slot.className = 'slot';
        slot.innerHTML = `
            <img src="${info.imgUrl}">
            <div style="font-size:0.7rem">${info.name}</div>
            <div style="color:cyan; font-size:0.7rem">⚡${info.cost}</div>
        `;
        slot.onclick = () => {
            document.querySelectorAll('.slot').forEach(s => s.classList.remove('selected'));
            slot.classList.add('selected');
            selectedUnitIdx = idx;
        };
        container.appendChild(slot);
    });
}

function drawEnemies() {
    enemies.forEach(e => {
        ctx.save();
        if (e.img) {
            // 이미지가 있을 경우
            ctx.drawImage(e.img, e.x - 15, e.y - 15, 30, 30);
        } else {
            // 이미지가 없을 경우 현재 스테이지 색상으로 원 그리기
            ctx.fillStyle = e.color;
            ctx.beginPath();
            ctx.arc(e.x, e.y, 15, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // 체력바 (아기자기한 스타일)
        const healthBarWidth = 30;
        ctx.fillStyle = "#eee";
        ctx.fillRect(e.x - 15, e.y - 25, healthBarWidth, 5);
        ctx.fillStyle = "#ff7675";
        ctx.fillRect(e.x - 15, e.y - 25, (e.hp / e.maxHp) * healthBarWidth, 5);
        ctx.restore();
    });
}

function updateBattleStats() {
    const lifeEl = document.getElementById('life-display');
    const manaEl = document.getElementById('mana-display');
    const stageEl = document.getElementById('current-stage');
    const leftEl = document.getElementById('enemies-left'); // 남은 적 수 표시 요소

    // 총 남은 적 계산: 현재 맵에 살아있는 적(enemies.length) + 아직 스폰되지 않은 적(enemiesToSpawn)
    const totalEnemiesRemaining = enemies.length + enemiesToSpawn;

    // 라이프 업데이트
    if (lifeEl) {
        lifeEl.innerText = battleLife;
    }
    
    // 마나 업데이트
    if (manaEl) {
        manaEl.innerText = battleMana;
    }
    
    // 스테이지 번호 업데이트
    if (stageEl) {
        stageEl.innerText = currentStage;
    }

    // 남은 적 수 업데이트
    if (leftEl) {
        leftEl.innerText = totalEnemiesRemaining;
    }
}

// === 게임 루프 ===
function gameLoop() {
    if (!isGameRunning) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    drawMap();
    spawnEnemy(); // 스테이지별 적 생성 (여기서만 생성됨)
    updateEnemies(); 
    drawEnemies();
    updateTowers();
    updateProjectiles();
    drawDamageTexts();

    // 스테이지 클리어 체크: 남은 적이 없고 생성할 적도 없을 때
    if (enemiesToSpawn <= 0 && enemies.length === 0) {
        currentStage++;
        startStage(); // Alert 없이 바로 다음 스테이지 진행
    }

    frame++;
    gameLoopId = requestAnimationFrame(gameLoop);
}

function drawMap() {
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for(let i=1; i<path.length; i++) ctx.lineTo(path[i].x, path[i].y);
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 45;
    ctx.lineCap = "round";
    ctx.lineJoin = "round"; // 꺾이는 부분 부드럽게
    ctx.stroke();
    
    // 길 중앙선 추가 (더 귀엽게)
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 10]);
    ctx.stroke();
    ctx.setLineDash([]); // 대시 초기화
}

function updateEnemies() {
    // [기존의 60프레임마다 강제 생성하던 코드 삭제됨]

    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        const target = path[e.pathIndex + 1];

        if (!target) {
            battleLife--;
            updateBattleStats();
            enemies.splice(i, 1);
            if (battleLife <= 0) {
                alert("Game Over!");
                endBattle();
            }
            continue;
        }

        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const dist = Math.hypot(dx, dy);

        if (dist < e.speed) {
            e.x = target.x;
            e.y = target.y;
            e.pathIndex++;
        } else {
            e.x += (dx / dist) * e.speed;
            e.y += (dy / dist) * e.speed;
        }
    }
}


/* --- 6. 전투 시스템 (Canvas) 내 updateTowers 함수 수정 --- */
function updateTowers() {
    towers.forEach(t => {
        // 타워 그리기 (생략 - 기존 유지)
        const img = unitImages[t.typeId];
        if (img && img.complete) {
            ctx.drawImage(img, t.x - 20, t.y - 20, 40, 40);
        }

        if (Date.now() - t.lastShot > t.speed) {
            const target = enemies.find(e => Math.hypot(e.x - t.x, e.y - t.y) <= t.range);
            if (target) {
                // [변경] 별도 배열에서 typeId로 이펙트 설정 찾기
                const config = BULLET_CONFIGS.find(c => c.typeId === t.typeId) || BULLET_CONFIGS[0];
                
                projectiles.push({
                    x: t.x, y: t.y,
                    target: target,
                    damage: t.damage,
                    speed: config.speed,
                    color: config.color,
                    size: config.size
                });
                t.lastShot = Date.now();
            }
        }
    });
}

function updateProjectiles() {
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        
        // 타겟이 존재하지 않거나 이미 제거된 경우 발사체 삭제
        if (!enemies.includes(p.target)) {
            projectiles.splice(i, 1);
            continue;
        }

        const t = p.target;
        const dx = t.x - p.x;
        const dy = t.y - p.y;
        const dist = Math.hypot(dx, dy);

        // 발사체가 적에게 닿았을 때 (명중)
        if (dist < p.speed) {
            // 데미지 텍스트 생성
            damageTexts.push({
                x: t.x + (Math.random() * 20 - 10),
                y: t.y - 10,
                text: p.damage,
                color: p.color,
                life: 1.0
            });

            // 적 체력 감소
            t.hp -= p.damage;

            // 적 처치 시 로직
            if (t.hp <= 0) {
                const idx = enemies.indexOf(t);
                if (idx > -1) {
                    enemies.splice(idx, 1);
                    
                    // 스테이지별 동적 보상 지급 (spawnEnemy에서 설정된 값 사용)
                    playerData.gold += t.reward;    // 골드 획득
                    battleMana += t.manaBonus;      // 마나 획득
                    
                    // UI 즉시 갱신
                    updateBattleStats(); 
                    updateGlobalUI();
                    saveData(); // 골드 획득 후 데이터 저장
                }
            }
            // 적을 맞춘 발사체 삭제
            projectiles.splice(i, 1);
        } else {
            // 발사체 이동
            p.x += (dx / dist) * p.speed;
            p.y += (dy / dist) * p.speed;

            // 발사체 그리기
            ctx.save();
            ctx.shadowBlur = 10;
            ctx.shadowColor = p.color;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }
}