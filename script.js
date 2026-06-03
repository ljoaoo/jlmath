let gameData = {
    username: "",
    currentLevel: 1,
    currentStage: 1,
    lives: 3,
    maxStages: 15,
    hasUsedChance: false,
    unlockedLevels: [1],
    helpsRemaining: 5,
    levels: {
        1: { name: "Iniciante", operations: ['+', '-'], range: [5, 40], maxHelps: 5 },
        2: { name: "Intermediário", operations: ['X', '+', '-'], range: [10, 80], maxHelps: 3 },
        3: { name: "Avançado", operations: ['X', '/', '+', '-'], range: [30, 200], maxHelps: 2 },
        4: { name: "Lendário", operations: ['X', '/', '+', '-'], range: [50, 500], maxHelps: 1 }
    }
};

let isRegisterMode = false;
let currentQuestion = null;
let usedQuestions = new Set();

// Variáveis para o Comando Secreto
let secretKeys = "";
const SECRET_COMMAND = "joao lucas";

// Elementos do DOM
const screens = {
    welcome: document.getElementById('welcome-screen'),
    selection: document.getElementById('level-selection'),
    game: document.getElementById('game-screen'),
    container: document.getElementById('game-container'),
    admin: document.getElementById('admin-modal')
};

const displays = {
    playerName: document.getElementById('player-name'),
    lives: document.getElementById('lives-container'),
    level: document.getElementById('current-level-display'),
    progressPercent: document.getElementById('progress-percent'),
    progressBar: document.getElementById('progress-bar-fill'),
    question: document.getElementById('question-text'),
    options: document.getElementById('options-container'),
    feedback: document.getElementById('feedback-message'),
    helpCount: document.getElementById('help-count'),
    helpModal: document.getElementById('help-modal'),
    helpExplanation: document.getElementById('help-explanation')
};

// --- INICIALIZAÇÃO DO JOGO ---

function initializeGame(username) {
    // Tenta carregar o usuário ou cria um novo se não existir
    let user = authenticateUser(username, "1234");

    if (!user) {
        registerUser(username, "1234");
        user = authenticateUser(username, "1234");
    }

    // Configura os dados do jogo
    gameData.username = username;
    gameData.unlockedLevels = user.progress.unlockedLevels;
    gameData.currentLevel = user.progress.currentLevel;
    gameData.currentStage = user.progress.currentStage;
    gameData.helpsRemaining = user.progress.helpsRemaining || 5;

    displays.playerName.innerText = username;

    // Troca de tela
    screens.welcome.classList.add('hidden');
    screens.container.classList.remove('hidden');

    updateLevelCards();
    window.history.pushState({ screen: 'menu' }, '');
}

// Configuração do botão de início
document.getElementById('start-game-btn').onclick = () => {
    const nameInput = document.getElementById('player-name-input');
    const name = nameInput.value.trim();

    if (name) {
        initializeGame(name);
    } else {
        alert("Por favor, digite seu nome!");
    }
};

// Permitir apertar Enter para começar
document.getElementById('player-name-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        document.getElementById('start-game-btn').click();
    }
});

// --- CONTROLE DE NAVEGAÇÃO ---

function initNavigation() {
    window.history.pushState({ screen: 'menu' }, '');
    window.onpopstate = (event) => {
        if (!screens.game.classList.contains('hidden')) {
            goToMenu();
            window.history.pushState({ screen: 'menu' }, '');
        } else if (!screens.selection.classList.contains('hidden')) {
            window.history.pushState({ screen: 'menu' }, '');
        }
    };
}

function goToMenu() {
    screens.game.classList.add('hidden');
    document.getElementById('result-modal').classList.add('hidden');
    screens.selection.classList.remove('hidden');
    updateLevelCards();
}

// --- COMANDO SECRETO ("joao lucas") ---

document.addEventListener('keydown', (e) => {
    secretKeys += e.key.toLowerCase();
    if (secretKeys.length > SECRET_COMMAND.length) {
        secretKeys = secretKeys.substring(secretKeys.length - SECRET_COMMAND.length);
    }
    if (secretKeys === SECRET_COMMAND) {
        openAdminPanel();
        secretKeys = "";
    }
});

function openAdminPanel() {
    const users = getAllUsers();
    const tbody = document.getElementById('admin-users-body');
    tbody.innerHTML = '';
    Object.keys(users).forEach(username => {
        const user = users[username];
        const row = `<tr>
            <td>${username}</td>
            <td>${user.password}</td>
            <td>Nível ${user.progress.currentLevel} (Fase ${user.progress.currentStage})</td>
        </tr>`;
        tbody.innerHTML += row;
    });
    screens.admin.classList.remove('hidden');
}

document.getElementById('close-admin-btn').onclick = () => screens.admin.classList.add('hidden');

// --- LÓGICA DO JOGO ---

function updateLevelCards() {
    Object.keys(gameData.levels).forEach(id => {
        const levelId = parseInt(id);
        const card = document.querySelector(`.level-card[data-level="${levelId}"]`);
        const btn = card.querySelector('.play-btn');
        if (gameData.unlockedLevels.includes(levelId)) {
            card.classList.remove('locked');
            btn.disabled = false;
            btn.innerText = (gameData.currentLevel === levelId && gameData.currentStage > 1) ?
                `Continuar (${Math.round(((gameData.currentStage-1)/15)*100)}%)` : "Jogar";
        } else {
            card.classList.add('locked');
            btn.disabled = true;
            btn.innerText = "Bloqueado";
        }
    });
}

document.querySelectorAll('.level-card .play-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const levelId = parseInt(e.target.closest('.level-card').dataset.level);
        if (gameData.unlockedLevels.includes(levelId)) startLevel(levelId);
    });
});

function startLevel(levelId) {
    if (gameData.currentLevel !== levelId) {
        gameData.currentLevel = levelId;
        gameData.currentStage = 1;
        gameData.helpsRemaining = gameData.levels[levelId].maxHelps;
    }
    gameData.lives = 3;
    gameData.hasUsedChance = false;
    usedQuestions.clear();
    screens.selection.classList.add('hidden');
    screens.game.classList.remove('hidden');
    window.history.pushState({ screen: 'game' }, '');
    updateHeader();
    generateQuestion();
}

function updateHeader() {
    displays.level.innerText = gameData.levels[gameData.currentLevel].name;
    const percentage = Math.round(((gameData.currentStage - 1) / gameData.maxStages) * 100);
    displays.progressPercent.innerText = `${percentage}%`;
    displays.progressBar.style.width = `${percentage}%`;
    displays.helpCount.innerText = gameData.helpsRemaining;

    displays.lives.innerHTML = '';
    for (let i = 0; i < gameData.lives; i++) {
        displays.lives.innerHTML += '<img src="https://emojiapi.dev/api/v1/heart_suit/64.png" class="ios-emoji" alt="heart">';
    }
    saveUserProgress();
}

function generateQuestion() {
    const level = gameData.levels[gameData.currentLevel];
    let n1, n2, op, answer, questionText;
    for (let i = 0; i < 15; i++) {
        op = level.operations[Math.floor(Math.random() * level.operations.length)];
        if (op === '+') {
            n1 = Math.floor(Math.random() * level.range[1]) + level.range[0];
            n2 = Math.floor(Math.random() * level.range[1]) + level.range[0];
            answer = n1 + n2;
        } else if (op === '-') {
            n1 = Math.floor(Math.random() * level.range[1]) + level.range[0];
            n2 = Math.floor(Math.random() * (n1 - 5)) + 1;
            answer = n1 - n2;
        } else if (op === 'X') {
            let multRange = gameData.currentLevel === 4 ? 20 : 12;
            n1 = Math.floor(Math.random() * multRange) + 2;
            n2 = Math.floor(Math.random() * multRange) + 2;
            answer = n1 * n2;
        } else if (op === '/') {
            let divRange = gameData.currentLevel === 4 ? 15 : 10;
            n2 = Math.floor(Math.random() * divRange) + 2;
            answer = Math.floor(Math.random() * 12) + 2;
            n1 = n2 * answer;
        }
        questionText = `${n1} ${op} ${n2}`;
        if (!usedQuestions.has(questionText)) break;
    }
    usedQuestions.add(questionText);
    currentQuestion = { text: questionText, answer: answer, n1: n1, n2: n2, op: op };
    displays.question.innerText = `${currentQuestion.text.replace('X', '×')} = ?`;
    generateOptions(answer);
}

function generateOptions(correct) {
    displays.options.innerHTML = '';
    let options = [correct];
    while (options.length < 4) {
        let range = Math.max(15, Math.floor(correct * 0.3));
        let fake = correct + (Math.floor(Math.random() * (range * 2)) - range);
        if (fake !== correct && fake >= 0 && !options.includes(fake)) options.push(fake);
    }
    options.sort(() => Math.random() - 0.5);
    options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerText = opt;
        btn.onclick = () => checkAnswer(opt);
        displays.options.appendChild(btn);
    });
}

function checkAnswer(selected) {
    if (selected === currentQuestion.answer) {
        showFeedback("Correto! 🌟", "correct");
        setTimeout(() => {
            if (gameData.currentStage < gameData.maxStages) {
                gameData.currentStage++;
                updateHeader();
                generateQuestion();
            } else {
                winLevel();
            }
        }, 1000);
    } else {
        gameData.lives--;
        updateHeader();
        showFeedback("Ops! Errado. ❌", "wrong");
        if (gameData.lives <= 0) {
            if (!gameData.hasUsedChance) {
                document.getElementById('nova-chance-btn').classList.remove('hidden');
            } else {
                gameOver();
            }
        } else {
            setTimeout(generateQuestion, 1000);
        }
    }
}

function showFeedback(msg, type) {
    displays.feedback.innerText = msg;
    displays.feedback.className = type;
    displays.feedback.classList.remove('hidden');
    setTimeout(() => displays.feedback.classList.add('hidden'), 1000);
}

// --- SISTEMA DE AJUDA ---

document.getElementById('help-btn').onclick = () => {
    if (gameData.helpsRemaining > 0) {
        gameData.helpsRemaining--;
        updateHeader();
        showHelpExplanation();
    }
};

function showHelpExplanation() {
    const q = currentQuestion;
    let explanation = "";
    if (q.op === '+') {
        explanation = `Para somar <strong>${q.n1}</strong> e <strong>${q.n2}</strong>, você pode somar primeiro as dezenas e depois as unidades. Tente juntar tudo!`;
    } else if (q.op === '-') {
        explanation = `Você tem <strong>${q.n1}</strong> e precisa tirar <strong>${q.n2}</strong>. Pense em quanto falta de ${q.n2} para chegar em ${q.n1}.`;
    } else if (q.op === 'X') {
        explanation = `Multiplicar <strong>${q.n1}</strong> por <strong>${q.n2}</strong> é o mesmo que somar o número ${q.n1}, ${q.n2} vezes seguidas.`;
    } else if (q.op === '/') {
        explanation = `Dividir <strong>${q.n1}</strong> por <strong>${q.n2}</strong> é descobrir quantas vezes o ${q.n2} cabe dentro do ${q.n1}.`;
    }
    displays.helpExplanation.innerHTML = explanation;
    displays.helpModal.classList.remove('hidden');
}

document.getElementById('close-help-btn').onclick = () => displays.helpModal.classList.add('hidden');

// --- NOVA CHANCE ---
document.getElementById('nova-chance-btn').onclick = () => {
    document.getElementById('nova-chance-btn').classList.add('hidden');
    document.getElementById('chance-modal').classList.remove('hidden');
    const n1 = Math.floor(Math.random() * 100) + 50;
    const n2 = Math.floor(Math.random() * 100) + 50;
    const ans = n1 + n2;
    document.getElementById('chance-question').innerText = `Quanto é ${n1} + ${n2}?`;
    document.getElementById('submit-chance').onclick = () => {
        const userAns = parseInt(document.getElementById('chance-input').value);
        if (userAns === ans) {
            gameData.lives = 1;
            gameData.hasUsedChance = true;
            document.getElementById('chance-modal').classList.add('hidden');
            document.getElementById('chance-input').value = '';
            updateHeader();
            generateQuestion();
        } else {
            gameOver();
        }
    };
};

function winLevel() {
    const hasNext = gameData.currentLevel < 4;
    if (hasNext) {
        const nextLevel = gameData.currentLevel + 1;
        if (!gameData.unlockedLevels.includes(nextLevel)) {
            gameData.unlockedLevels.push(nextLevel);
        }
        saveUserProgress();
        document.getElementById('next-level-btn').classList.remove('hidden');
        showResult("Nível Concluído!", `Parabéns! Você desbloqueou o nível ${gameData.levels[nextLevel].name}.`);
    } else {
        document.getElementById('next-level-btn').classList.add('hidden');
        showResult("VOCÊ É UMA LENDA!", "Completou o desafio supremo da matemática!");
    }
}

function gameOver() {
    document.getElementById('next-level-btn').classList.add('hidden');
    showResult("Game Over", "Você perdeu todas as chances. Tente novamente!");
}

function showResult(title, text) {
    document.getElementById('result-modal').classList.remove('hidden');
    document.getElementById('result-title').innerText = title;
    document.getElementById('result-text').innerText = text;
    document.getElementById('chance-modal').classList.add('hidden');
}

document.getElementById('next-level-btn').onclick = () => {
    const nextLevel = gameData.currentLevel + 1;
    document.getElementById('result-modal').classList.add('hidden');
    startLevel(nextLevel);
};

document.getElementById('restart-btn').onclick = goToMenu;

document.getElementById('logout-btn').onclick = () => {
    saveUserProgress();
    location.reload();
};

function saveUserProgress() {
    if (gameData.username) {
        updateUserProgress(gameData.username, {
            unlockedLevels: gameData.unlockedLevels,
            currentLevel: gameData.currentLevel,
            currentStage: gameData.currentStage,
            helpsRemaining: gameData.helpsRemaining
        });
    }
}

// --- INICIALIZAÇÃO ---
initNavigation();
// O jogo agora espera o clique no botão de início para chamar initializeGame()
window.addEventListener('beforeunload', () => saveUserProgress());
setInterval(() => saveUserProgress(), 30000);