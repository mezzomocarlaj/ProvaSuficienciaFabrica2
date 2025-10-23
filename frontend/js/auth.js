const API_BASE_URL = '/api';

/**
 * Verifica a sessão do usuário e redireciona conforme necessário.
 * - Se o usuário estiver logado e em uma página pública (login/index), redireciona para o dashboard.
 * - Se o usuário não estiver logado e tentar acessar uma página privada (dashboard), redireciona para o login.
 */
function checkSessionAndRedirect() {
    const token = localStorage.getItem('access_token');
    const path = window.location.pathname;

    // Log para depuração da sessão
    console.log('Verificando sessão. Path:', path, 'Token:', token ? 'Existe' : 'Não existe');

    // Lista de páginas públicas, incluindo a rota raiz '/'
    const publicPages = ['login.html', 'index.html', '', '/'];
    const privatePages = ['dashboard.html'];

    if (token) {
        // Se o usuário está logado e acessa uma página pública, redireciona para o dashboard
        if (publicPages.some(p => path.endsWith(p))) {
            console.log("Usuário logado detectado. Redirecionando para o dashboard...");
            window.location.replace('dashboard.html');
        }
    } else {
        // Se o usuário não está logado e tenta acessar uma página privada, redireciona para o login
        if (privatePages.some(p => path.endsWith(p))) {
            console.log("Usuário não autenticado. Redirecionando para a página de login...");
            window.location.replace('login.html');
        }
    }
}

function showMessage(message, type = 'info') {
    const messageDiv = document.getElementById('message');
    messageDiv.textContent = message;
    messageDiv.className = 'message ' + type;
    messageDiv.style.display = 'block';
    setTimeout(() => messageDiv.style.display = 'none', 5000);
}

function showLogin() {
    document.getElementById('loginForm').classList.add('active');
    document.getElementById('registerForm').classList.remove('active');
    document.querySelectorAll('.tab-btn')[0].classList.add('active');
    document.querySelectorAll('.tab-btn')[1].classList.remove('active');
}

function showRegister() {
    document.getElementById('loginForm').classList.remove('active');
    document.getElementById('registerForm').classList.add('active');
    document.querySelectorAll('.tab-btn')[0].classList.remove('active');
    document.querySelectorAll('.tab-btn')[1].classList.add('active');
}

async function makeRequest(endpoint, method = 'GET', data = null, requiresAuth = false) {
    const config = {
        method: method,
        headers: { 'Content-Type': 'application/json' }
    };
    if (data) config.body = JSON.stringify(data);
    if (requiresAuth) {
        const token = localStorage.getItem('access_token');
        if (token) {
            config.headers['Authorization'] = 'Bearer ' + token;
        } else {
            // Se a autenticação é necessária e não há token, redireciona para o login
            checkSessionAndRedirect();
            return { success: false, status: 401, data: { message: 'Token não encontrado' } };
        }
    }
    try {
        const response = await fetch(API_BASE_URL + endpoint, config);
        if (response.status === 401) {
             // Token inválido ou expirado, limpa o storage e redireciona
             localStorage.removeItem('access_token');
             localStorage.removeItem('user_data');
             checkSessionAndRedirect();
        }
        const result = await response.json();
        return { success: response.ok, status: response.status, data: result };
    } catch (error) {
        return { success: false, status: 0, data: { message: 'Erro de conexão com o servidor' } };
    }
}

async function register(name, email, password) {
    const result = await makeRequest('/register', 'POST', { name: name, email: email, password: password });
    if (result.success) {
        showMessage('Usuário registrado com sucesso! Faça login.', 'success');
        showLogin();
        return true;
    } else {
        showMessage(result.data.message || 'Erro ao registrar usuário', 'error');
        return false;
    }
}

async function login(email, password) {
    const result = await makeRequest('/login', 'POST', { email: email, password: password });
    if (result.success) {
        localStorage.setItem('access_token', result.data.access_token);
        localStorage.setItem('user_data', JSON.stringify(result.data.user));
        showMessage('Login realizado com sucesso!', 'success');
        setTimeout(() => window.location.href = 'dashboard.html', 1500);
        return true;
    } else {
        showMessage(result.data.message || 'Erro ao fazer login', 'error');
        return false;
    }
}

document.addEventListener('DOMContentLoaded', function() {
    // Verifica o estado da sessão em cada carregamento de página
    checkSessionAndRedirect();

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;
            if (!email || !password) {
                showMessage('Por favor, preencha todos os campos', 'error');
                return;
            }
            await login(email, password);
        });
    }

    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const name = document.getElementById('registerName').value;
            const email = document.getElementById('registerEmail').value;
            const password = document.getElementById('registerPassword').value;
            if (!name || !email || !password) {
                showMessage('Por favor, preencha todos os campos', 'error');
                return;
            }
            if (password.length < 6) {
                showMessage('A senha deve ter pelo menos 6 caracteres', 'error');
                return;
            }
            await register(name, email, password);
        });
    }
});