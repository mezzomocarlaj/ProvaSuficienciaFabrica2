// Configuração da API
const API_BASE_URL = 'http://localhost:5000/api';

// Global state
let currentUser = null;
let tasks = [];
let editingTaskId = null;

// Utility functions
function showMessage(message, type = 'info') {
    const messageDiv = document.getElementById('message');
    messageDiv.textContent = message;
    messageDiv.className = `message ${type}`;
    messageDiv.style.display = 'block';

    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 5000);
}

// API calls (reusing from auth.js)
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

// Authentication check
function checkAuth() {
    const token = localStorage.getItem('access_token');
    const userData = localStorage.getItem('user_data');

    if (!token || !userData) {
        window.location.href = 'login.html';
        return false;
    }

    currentUser = JSON.parse(userData);
    return true;
}

function logout() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_data');
    window.location.href = 'login.html';
}

// Task management functions
async function loadTasks() {
    const result = await makeRequest('/tasks', 'GET', null, true);

    if (result.success) {
        tasks = result.data.tasks;
        renderTasks();
        updateTasksCounter();
    } else {
        if (result.status === 401) {
            logout();
        } else {
            showMessage('Erro ao carregar tarefas: ' + result.data.message, 'error');
        }
    }
}

async function createTask(title, description) {
    const result = await makeRequest('/tasks', 'POST', {
        title: title,
        description: description
    }, true);

    if (result.success) {
        showMessage('Tarefa criada com sucesso!', 'success');
        document.getElementById('taskForm').reset();
        await loadTasks();
        return true;
    } else {
        showMessage('Erro ao criar tarefa: ' + result.data.message, 'error');
        return false;
    }
}

async function updateTask(taskId, title, description) {
    const result = await makeRequest(`/tasks/${taskId}`, 'PUT', {
        title: title,
        description: description
    }, true);

    if (result.success) {
        showMessage('Tarefa atualizada com sucesso!', 'success');
        editingTaskId = null;
        document.getElementById('taskForm').reset();
        document.querySelector('#taskForm button').textContent = 'Adicionar Tarefa';
        await loadTasks();
        return true;
    } else {
        showMessage('Erro ao atualizar tarefa: ' + result.data.message, 'error');
        return false;
    }
}

async function deleteTask(taskId) {
    if (!confirm('Tem certeza que deseja excluir esta tarefa?')) {
        return;
    }

    const result = await makeRequest(`/tasks/${taskId}`, 'DELETE', null, true);

    if (result.success) {
        showMessage('Tarefa excluída com sucesso!', 'success');
        await loadTasks();
    } else {
        showMessage('Erro ao excluir tarefa: ' + result.data.message, 'error');
    }
}

function updateTasksCounter() {
    const tasksCountElement = document.getElementById('tasksCount');
    if (tasksCountElement) {
        const count = tasks.length;
        let text = '';

        if (count === 0) {
            text = 'Nenhuma tarefa';
        } else if (count === 1) {
            text = '1 tarefa';
        } else {
            text = `${count} tarefas`;
        }

        tasksCountElement.textContent = text;
        console.log(`DEBUG: Contador atualizado para: ${text}`);
    }
}

// UI functions
function renderTasks() {
    const tasksList = document.getElementById('tasksList');

    if (tasks.length === 0) {
        tasksList.innerHTML = '<div class="no-tasks"><p>📝 Nenhuma tarefa cadastrada ainda.</p><p>Use o formulário acima para criar sua primeira tarefa!</p></div>';
        return;
    }

    tasksList.innerHTML = tasks.map(task => `
        <div class="task-item" data-task-id="${task.id}">
            <div class="task-content">
                <h3 class="task-title">${escapeHtml(task.title)}</h3>
                ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
                <small class="task-date">
                    Criado em: ${formatDate(task.created_at)}
                    ${task.updated_at !== task.created_at ? ` | Atualizado em: ${formatDate(task.updated_at)}` : ''}
                </small>
            </div>
            <div class="task-actions">
                <button class="btn-edit" onclick="editTask(${task.id})">✏️ Editar</button>
                <button class="btn-delete" onclick="deleteTask(${task.id})">🗑️ Excluir</button>
            </div>
        </div>
    `).join('');
}

function editTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    document.getElementById('taskTitle').value = task.title;
    document.getElementById('taskDescription').value = task.description || '';
    document.querySelector('#taskForm button').textContent = 'Atualizar Tarefa';

    editingTaskId = taskId;

    // Scroll to form
    document.querySelector('.task-form-container').scrollIntoView({ behavior: 'smooth' });
}

function cancelEdit() {
    editingTaskId = null;
    document.getElementById('taskForm').reset();
    document.querySelector('#taskForm button').textContent = 'Adicionar Tarefa';
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR') + ' às ' + date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    if (!checkAuth()) {
        return;
    }

    // Set user name
    document.getElementById('userName').textContent = currentUser.name;

    // Load initial data
    loadTasks();

    // Task form handler
    const taskForm = document.getElementById('taskForm');
    taskForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const title = document.getElementById('taskTitle').value.trim();
        const description = document.getElementById('taskDescription').value.trim();

        if (!title) {
            showMessage('Por favor, informe o título da tarefa', 'error');
            return;
        }

        // Desabilitar botão durante envio
        const submitBtn = document.querySelector('#taskForm button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="btn-loading">Salvando...</span>';

        try {
            if (editingTaskId) {
                await updateTask(editingTaskId, title, description);
            } else {
                await createTask(title, description);
            }
        } finally {
            // Reabilitar botão
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    });

    // Add cancel button for editing (only if doesn't exist)
    if (!document.querySelector('.btn-cancel')) {
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.textContent = 'Cancelar';
        cancelBtn.className = 'btn-cancel';
        cancelBtn.style.display = 'none';
        cancelBtn.onclick = cancelEdit;

        const formActions = document.querySelector('.form-actions');
        formActions.appendChild(cancelBtn);
    }

    // Monitor form changes to show/hide cancel button
    const observer = new MutationObserver(function() {
        const submitBtn = document.querySelector('#taskForm button[type="submit"]');
        const cancelBtn = document.querySelector('.btn-cancel');

        if (submitBtn && submitBtn.textContent.includes('Atualizar')) {
            cancelBtn.style.display = 'inline-block';
        } else {
            cancelBtn.style.display = 'none';
        }
    });

    observer.observe(taskForm, { childList: true, subtree: true, characterData: true });
});

// Expose functions globally for onclick handlers
window.editTask = editTask;
window.deleteTask = deleteTask;
window.logout = logout;
