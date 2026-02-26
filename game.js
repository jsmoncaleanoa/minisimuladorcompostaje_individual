// Game Configuration
const CONFIG = {
    OPTIMAL: {
        TEMP: [40, 60],
        MOISTURE: [40, 60],
        OXYGEN: [10, 100],
        CN: [25, 30]
    },
    SCORING: 10, // Points per optimal turn
    TIP_COST: 20
};

// Game State
let gameState = {
    isGameOver: false,
    currentPlayer: 0,
    day: 1,
    maxDays: 15,
    players: [
        {
            name: "Jugador 1",
            score: 0,
            compost: {
                temperature: 25,
                moisture: 50,
                cnRatio: 30,
                oxygen: 18,
                organicMatter: 100
            }
        }
    ]
};

function enviarResultado(jugador, puntaje, dias, promedio) {
    // URL extracted from the shortlink
    const url = "https://docs.google.com/forms/d/e/1FAIpQLSc4WpTY8MAtUPf3as32WeCGJ6L1Ymib8kJFoXnyV_uix_grzA/formResponse";

    const datos = new URLSearchParams();
    datos.append("entry.1979912118", jugador);
    datos.append("entry.592150226", puntaje);
    datos.append("entry.721771357", dias);
    datos.append("entry.1983246581", promedio);

    try {
        fetch(url, {
            method: 'POST',
            mode: 'no-cors',
            body: datos
        }).catch(e => console.error(e));
    } catch (error) {
        console.error("Error en la petición de envío:", error);
    }
}

function startGameFromSetup() {
    const p1Name = document.getElementById('setup-p1-name').value || "Jugador 1";
    const days = parseInt(document.getElementById('setup-days').value) || 15;

    gameState.players[0].name = p1Name;
    gameState.maxDays = days;

    // Update UI elements with names
    document.getElementById('p1-display-name').innerText = p1Name;

    // Hide modal and show game
    document.getElementById('setup-modal').style.display = 'none';
    document.getElementById('game-board').style.display = 'flex';
    document.getElementById('game-info').style.display = 'block';

    updateUI();
}

function handleAction(action, playerIndex) {
    if (gameState.isGameOver) return;
    if (playerIndex !== gameState.currentPlayer) return;

    const player = gameState.players[playerIndex];
    const compost = player.compost;

    switch (action) {
        case 'carbon':
            compost.cnRatio += 5;
            compost.temperature -= 2;
            logAlert(`${player.name} añadió carbono (+5 C/N, -2°C)`);
            break;
        case 'nitrogen':
            compost.cnRatio -= 5;
            compost.temperature += 3;
            logAlert(`${player.name} añadió nitrógeno (-5 C/N, +3°C)`);
            break;
        case 'water':
            compost.moisture = Math.min(100, compost.moisture + 15);
            compost.temperature -= 1;
            logAlert(`${player.name} añadió agua (+15% Humedad, -1°C)`);
            break;
        case 'turn':
            compost.oxygen = Math.min(21, compost.oxygen + 8);
            compost.temperature -= 2;
            logAlert(`${player.name} volteó el compost (+8% Oxígeno, -2°C)`);
            break;
    }

    simulatePlayerDay(playerIndex);
    switchTurn();
}

function buyTip(playerIndex) {
    if (playerIndex !== gameState.currentPlayer) return;
    const player = gameState.players[playerIndex];

    if (player.score < CONFIG.TIP_COST) {
        logAlert("No tienes suficientes puntos para un consejo.");
        return;
    }

    player.score -= CONFIG.TIP_COST;
    const advice = getAdvice(player.compost);

    // Show advice in mascot bubble
    const bubble = document.getElementById(`p${playerIndex + 1}-bubble`);
    bubble.innerText = `💡 ${advice}`;
    bubble.style.color = "#c2185b";

    showFloatingText(playerIndex, `-${CONFIG.TIP_COST}`, 'red');
    updateUI();
}

function getAdvice(c) {
    if (c.temperature < 40) return "¡Uff, qué frío! Añade nitrógeno para calentar.";
    if (c.temperature > 60) return "¡Quema! Voltea el compost para enfriar.";
    if (c.moisture < 40) return "Está muy seco. ¡Necesito agua!";
    if (c.moisture > 60) return "Me ahogo... ¡Añade carbono (aserrín/cartón)!";
    if (c.oxygen < 10) return "¡No puedo respirar! Voltéame pronto.";
    return "¡Todo va genial! Sigue así.";
}

function simulatePlayerDay(index) {
    const player = gameState.players[index];
    const compost = player.compost;

    let activity = (
        compost.cnRatio >= 25 && compost.cnRatio <= 30 &&
        compost.moisture >= 40 && compost.moisture <= 60 &&
        compost.oxygen > 10
    ) ? 2.5 : 0.8;

    compost.temperature = Math.min(75, compost.temperature + activity);
    compost.organicMatter -= activity;
    compost.moisture -= Math.random() * 3 + 1;
    compost.oxygen -= Math.random() * 2 + 1;

    // Clamp values
    compost.moisture = Math.max(0, compost.moisture);
    compost.oxygen = Math.max(2, compost.oxygen);
    compost.cnRatio = Math.max(5, compost.cnRatio);

    let turnPoints = 0;
    if (compost.temperature >= CONFIG.OPTIMAL.TEMP[0] && compost.temperature <= CONFIG.OPTIMAL.TEMP[1]) turnPoints += 5;
    if (compost.moisture >= CONFIG.OPTIMAL.MOISTURE[0] && compost.moisture <= CONFIG.OPTIMAL.MOISTURE[1]) turnPoints += 5;
    if (compost.oxygen >= CONFIG.OPTIMAL.OXYGEN[0]) turnPoints += 5;
    if (compost.cnRatio >= CONFIG.OPTIMAL.CN[0] && compost.cnRatio <= CONFIG.OPTIMAL.CN[1]) turnPoints += 5;

    player.score += turnPoints;
    if (turnPoints > 0) showFloatingText(index, `+${turnPoints}`, turnPoints >= 15 ? 'gold' : 'green');
}

function switchTurn() {
    gameState.day++;
    if (gameState.day > gameState.maxDays) {
        endGame();
        return;
    }
    updateUI();
}

function updateUI() {
    const currentPlayer = gameState.players[0];
    document.getElementById('current-player-name').innerText = currentPlayer.name;
    document.getElementById('day-counter').innerText = `Día: ${gameState.day} / ${gameState.maxDays}`;

    document.getElementById('player1-panel').className = 'player-panel active';

    gameState.players.forEach((player, i) => {
        const idPrefix = 'p1';
        const c = player.compost;

        document.getElementById(`${idPrefix}-score`).innerText = player.score;
        document.getElementById(`${idPrefix}-temp`).innerText = c.temperature.toFixed(1);
        document.getElementById(`${idPrefix}-moisture`).innerText = c.moisture.toFixed(1);
        document.getElementById(`${idPrefix}-oxygen`).innerText = c.oxygen.toFixed(1);
        document.getElementById(`${idPrefix}-cn`).innerText = c.cnRatio.toFixed(1);

        document.getElementById(`${idPrefix}-temp-fill`).style.width = `${Math.min(100, (c.temperature / 80) * 100)}%`;
        document.getElementById(`${idPrefix}-moisture-fill`).style.width = `${c.moisture}%`;
        document.getElementById(`${idPrefix}-oxygen-fill`).style.width = `${(c.oxygen / 21) * 100}%`;
        document.getElementById(`${idPrefix}-cn-fill`).style.width = `${Math.min(100, (c.cnRatio / 60) * 100)}%`;

        updateMascot(i, c);
        updateIndicator(idPrefix, c);
    });
}

function updateMascot(index, c) {
    const mascot = document.getElementById(`p${index + 1}-mascot`);
    const bubble = document.getElementById(`p${index + 1}-bubble`);

    let emoji = "🌱";
    let talk = "¡Estoy creciendo!";

    if (c.temperature > 65) { emoji = "🔥"; talk = "¡Estoy hirviendo!"; }
    else if (c.temperature < 30) { emoji = "🧊"; talk = "¡Qué frío tengo!"; }
    else if (c.moisture > 70) { emoji = "🌊"; talk = "¡Glub glub... mucha agua!"; }
    else if (c.moisture < 30) { emoji = "🌵"; talk = "¡Me seco como el desierto!"; }
    else if (c.oxygen < 8) { emoji = "😵"; talk = "Agh... aire..."; }
    else { emoji = "🌿"; talk = "¡Me siento genial!"; }

    mascot.innerText = emoji;
    // Don't override the bubble if a paid tip was just shown (handled by buyTip)
    if (!bubble.innerText.startsWith("💡")) {
        bubble.innerText = talk;
        bubble.style.color = "#333";
    }
}

function updateIndicator(prefix, compost) {
    const el = document.getElementById(`${prefix}-status`);
    let issues = [];
    if (compost.temperature < 40) issues.push("Frío");
    if (compost.temperature > 60) issues.push("Caliente");
    if (compost.moisture < 40) issues.push("Seco");
    if (compost.moisture > 60) issues.push("Húmedo");
    if (compost.oxygen < 10) issues.push("Sin Aire");

    if (issues.length === 0) {
        el.innerText = "🌟 ¡Condiciones Óptimas!";
        el.style.color = "#2e7d32";
        el.style.background = "#e8f5e9";
    } else {
        el.innerText = "Estado: " + issues.join(", ");
        el.style.color = "#c62828";
        el.style.background = "#ffebee";
    }
}

function logAlert(msg) {
    document.getElementById('game-alerts').innerText = msg;
}

function showFloatingText(playerIndex, text, type) {
    const parent = document.getElementById(`player${playerIndex + 1}-panel`);
    const floater = document.createElement('div');
    floater.className = `floating-text ${type}`;
    floater.innerText = text;
    floater.style.position = 'absolute';
    floater.style.top = '20px';
    floater.style.right = '20px';
    floater.style.fontWeight = 'bold';
    floater.style.fontSize = '1.5rem';
    floater.style.color = type === 'red' ? '#c62828' : (type === 'gold' ? '#ffd700' : '#4caf50');
    floater.style.animation = 'floatUp 1s ease-out forwards';
    parent.appendChild(floater);
    setTimeout(() => floater.remove(), 1000);
}

function endGame() {
    if (gameState.isGameOver) return;
    gameState.isGameOver = true;

    const p1 = gameState.players[0];
    const avgScore = (p1.score / gameState.maxDays).toFixed(2);

    try {
        document.getElementById('winner-text').innerText = `¡Juego Terminado!`;
        document.getElementById('winner-score').innerHTML = `
            Puntaje Parcial: <strong>${p1.score}</strong><br>
            Puntaje Promedio por Día: <strong>${avgScore}</strong>
        `;
        document.getElementById('winner-modal').style.display = 'flex';
    } catch (e) {
        console.error("Error mostrando modal:", e);
    }

    // Submit score to Google Form (Player, Total Score, Days, Average Score)
    enviarResultado(p1.name, p1.score, gameState.maxDays, avgScore);
}

const style = document.createElement('style');
style.innerHTML = `@keyframes floatUp { 0% { transform: translateY(0); opacity: 1; } 100% { transform: translateY(-50px); opacity: 0; } }`;
document.head.appendChild(style);
