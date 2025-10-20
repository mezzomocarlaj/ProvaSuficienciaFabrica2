// Configuração da API
const API_BASE_URL = 'http://localhost:5000/api';

// Utility functions
function showMessage(message, type = 'info') {
    const messageDiv = document.getElementById('message');
    messageDiv.textContent = message;
    messageDiv.className = `message ${type}`;
    messageDiv.style.display = 'block';

    // Auto-hide after 5 seconds
    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 5000);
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

// API calls
async function makeRequest(endpoint, method = 'GET', data = null, requiresAuth = false) {
    const config = {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        }
    };

    if (data) {
        config.body = JSON.stringify(data);
    }

    if (requiresAuth) {
        const token = localStorage.getItem('access_token');
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        const result = await response.json();

        return {
            success: response.ok,
            status: response.status,
            data: result
        };
    } catch (error) {
        return {
            success: false,
            status: 0,
            data: { message: 'Erro de conexão com o servidor' }
        };
    }
}

// Authentication functions
async function register(name, email, password) {
    const result = await makeRequest('/register', 'POST', {
        name: name,
        email: email,
        password: password
    });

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
    const result = await makeRequest('/login', 'POST', {
        email: email,
        password: password
    });

    if (result.success) {
        localStorage.setItem('access_token', result.data.access_token);
        localStorage.setItem('user_data', JSON.stringify(result.data.user));

        showMessage('Login realizado com sucesso!', 'success');

        // Redirect to dashboard
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1500);

        return true;
    } else {
        showMessage(result.data.message || 'Erro ao fazer login', 'error');
        return false;
    }
}

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    // Check if already logged in
    const token = localStorage.getItem('access_token');
    if (token && window.location.pathname.includes('login.html')) {
        window.location.href = 'dashboard.html';
        return;
    }

    // Login form handler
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

    // Register form handler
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
