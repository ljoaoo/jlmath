const DB_KEY = 'math_game_db';

/**
 * Retorna o estado atual do banco de dados.
 */
function getDB() {
    try {
        const db = localStorage.getItem(DB_KEY);
        if (!db) {
            // Se não existir, inicializa um banco vazio
            const initialDB = { users: {} };
            localStorage.setItem(DB_KEY, JSON.stringify(initialDB));
            return initialDB;
        }
        return JSON.parse(db);
    } catch (e) {
        console.error("Erro ao ler o banco de dados:", e);
        return { users: {} };
    }
}

/**
 * Salva o objeto do banco de dados no LocalStorage de forma segura.
 */
function saveDB(db) {
    try {
        localStorage.setItem(DB_KEY, JSON.stringify(db));
        // Pequeno log para confirmar o salvamento no console (ajuda no debug)
        console.log("Banco de dados salvo com sucesso!");
    } catch (e) {
        console.error("Erro ao salvar no LocalStorage:", e);
    }
}

/**
 * Verifica se um usuário existe e se a senha está correta.
 */
function authenticateUser(username, password) {
    const db = getDB();
    const user = db.users[username];
    if (user && user.password === password) {
        return user;
    }
    return null;
}

/**
 * Cria um novo usuário no banco de dados.
 */
function registerUser(username, password) {
    const db = getDB();
    if (db.users[username]) return false;

    db.users[username] = {
        password: password,
        progress: {
            unlockedLevels: [1],
            currentLevel: 1,
            currentStage: 1,
            helpsRemaining: 5
        }
    };
    saveDB(db);
    return true;
}

/**
 * Atualiza o progresso de um usuário específico e força o salvamento.
 */
function updateUserProgress(username, progressData) {
    const db = getDB();
    if (db.users[username]) {
        db.users[username].progress = {
            unlockedLevels: progressData.unlockedLevels,
            currentLevel: progressData.currentLevel,
            currentStage: progressData.currentStage,
            helpsRemaining: progressData.helpsRemaining
        };
        saveDB(db);
        return true;
    }
    return false;
}

/**
 * Retorna a lista de todos os usuários.
 */
function getAllUsers() {
    return getDB().users;
}

// Inicializa o banco ao carregar o script para garantir que a chave exista
getDB();