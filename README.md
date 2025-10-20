# Task Manager

Um sistema completo de gerenciamento de tarefas desenvolvido com Flask (backend) e HTML/CSS/JavaScript puro (frontend), com autenticação JWT e operações CRUD.

## Características

**Autenticação segura** com JWT tokens e hash de senhas usando bcrypt. **CRUD completo** de tarefas com validação e controle de acesso por usuário. **Interface responsiva** com design moderno e gradientes. **Banco de dados** SQLite com migrations automáticas via SQLAlchemy.

## Estrutura do Projeto

```
projeto-carla/
├── backend/
│   ├── app.py              # Aplicação Flask principal e rotas
│   ├── auth.py             # Autenticação e validação JWT
│   ├── database.py         # Modelos SQLAlchemy (User, Task)
│   └── instance/           # Banco de dados SQLite
├── frontend/
│   ├── css/
│   │   └── style.css       # Estilos completos da aplicação
│   ├── js/
│   │   ├── app.js          # Lógica do dashboard e tarefas
│   │   └── auth.js         # Lógica de login/registro
│   ├── index.html          # Página inicial
│   ├── login.html          # Página de autenticação
│   └── dashboard.html      # Painel de tarefas
├── requirements.txt        # Dependências Python
├── Procfile               # Configuração para deploy
└── .gitignore             # Arquivos ignorados pelo Git
```

## Tecnologias Utilizadas

### Backend
**Flask** 2.3.3 - Framework web minimalista. **SQLAlchemy** 3.0.5 - ORM para banco de dados. **JWT Extended** 4.5.3 - Autenticação baseada em tokens. **Bcrypt** 1.0.1 - Hash seguro de senhas. **Flask-CORS** 4.0.0 - Suporte a requisições cross-origin. **Gunicorn** 21.2.0 - Servidor WSGI para produção.

### Frontend
HTML5, CSS3 e JavaScript vanilla. Design responsivo com gradientes e animações CSS. LocalStorage para persistência de tokens. Fetch API para comunicação com backend.

## Instalação e Configuração

### Pré-requisitos
Python 3.8 ou superior instalado. pip (gerenciador de pacotes Python).

### Passos para Instalação

1. Clone o repositório:
```bash
git clone <url-do-repositorio>
cd projeto-carla
```

2. **Crie e ative o ambiente virtual (venv)**:

**No Windows:**
```bash
python -m venv venv
venv\Scripts\activate
```

**No Linux/macOS:**
```bash
python3 -m venv venv
source venv/bin/activate
```

Você verá `(venv)` no início do prompt do terminal, indicando que o ambiente virtual está ativo.

3. Instale as dependências no ambiente isolado:
```bash
pip install -r requirements.txt
```

4. Configure variáveis de ambiente (opcional):
```bash
# Crie um arquivo .env na raiz do projeto
SECRET_KEY=sua-chave-secreta-aqui
JWT_SECRET_KEY=sua-chave-jwt-aqui
DATABASE_URL=sqlite:///tasks.db
```

5. Execute a aplicação:
```bash
cd backend
python app.py
```

6. Acesse no navegador:
```
http://localhost:5000
```

### Desativar o ambiente virtual

Quando terminar de trabalhar no projeto, desative o ambiente virtual:
```bash
deactivate
```

### Por que usar venv?

**Isolamento de dependências** - Cada projeto tem suas próprias bibliotecas sem conflitos. **Reprodutibilidade** - O requirements.txt garante que todos os desenvolvedores usem as mesmas versões. **Segurança** - Não instala pacotes diretamente no Python do sistema. **Facilidade de limpeza** - Basta deletar a pasta venv para remover tudo.

## Funcionalidades

### Autenticação
**Registro de usuários** com nome, email e senha. **Login seguro** com validação de credenciais. **Tokens JWT** com expiração de 24 horas. **Proteção de rotas** com decoradores personalizados.

### Gerenciamento de Tarefas
**Criar tarefas** com título e descrição opcional. **Listar tarefas** ordenadas por data de criação. **Editar tarefas** com formulário pré-preenchido. **Excluir tarefas** com confirmação de segurança. **Contador dinâmico** de tarefas cadastradas.

### Interface
**Dashboard intuitivo** com header e informações do usuário. **Formulário inline** para criar/editar tarefas. **Cards animados** para exibição de tarefas. **Mensagens de feedback** (sucesso, erro, info). **Design totalmente responsivo** para mobile e desktop.

## API Endpoints

### Autenticação

**POST /api/register** - Registrar novo usuário
```json
{
  "name": "Nome Completo",
  "email": "email@exemplo.com",
  "password": "senha123"
}
```

**POST /api/login** - Fazer login
```json
{
  "email": "email@exemplo.com",
  "password": "senha123"
}
```

### Tarefas (Requer autenticação)

**GET /api/tasks** - Listar todas as tarefas do usuário

**POST /api/tasks** - Criar nova tarefa
```json
{
  "title": "Título da tarefa",
  "description": "Descrição opcional"
}
```

**PUT /api/tasks/:id** - Atualizar tarefa
```json
{
  "title": "Novo título",
  "description": "Nova descrição"
}
```

**DELETE /api/tasks/:id** - Deletar tarefa

**GET /api/user** - Obter dados do usuário autenticado

## Banco de Dados

### Modelo User
```python
id: Integer (PK)
name: String(100)
email: String(120) UNIQUE
password: String(128) # Hash bcrypt
created_at: DateTime
```

### Modelo Task
```python
id: Integer (PK)
title: String(200)
description: Text
created_at: DateTime
updated_at: DateTime
user_id: Integer (FK) # Relacionamento com User
```

## Deploy

O projeto está configurado para deploy no Heroku ou plataformas similares.

### Heroku
```bash
heroku create nome-do-app
git push heroku main
heroku open
```

O `Procfile` já está configurado com Gunicorn:
```
web: cd backend && gunicorn app:app --bind 0.0.0.0:$PORT
```

## Segurança

**Senhas hasheadas** com bcrypt (work factor 12). **Tokens JWT** com assinatura e expiração configurável. **CORS configurado** para aceitar apenas origens autorizadas. **Validação de entrada** em todos os endpoints. **Proteção contra SQL injection** via SQLAlchemy ORM.

## Licença

Este projeto foi desenvolvido para fins educacionais na UTFPR.