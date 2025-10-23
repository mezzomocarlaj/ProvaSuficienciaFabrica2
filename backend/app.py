import os
from flask import Flask, request, jsonify, send_from_directory
from flask_jwt_extended import JWTManager, create_access_token
from flask_cors import CORS
from datetime import timedelta
from database import db, User, Task
from auth import create_user, authenticate_user, jwt_required_custom, get_current_user

# --- Configuração da Aplicação ---
app = Flask(__name__, static_folder='../frontend', static_url_path='')

# --- Configurações do App ---
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.environ.get('JWT_SECRET_KEY', 'jwt-secret-change-in-production')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=24)

# --- Configuração do Banco de Dados com Logs ---
db_url = os.environ.get('DATABASE_URL')

# Detecta se a URL do banco de dados é PostgreSQL (usado em produção como no Railway)
if db_url and db_url.startswith('postgres'):
    print("INFO: Usando banco de dados PostgreSQL (Produção).")
    # Converte 'postgres://' para 'postgresql://' para compatibilidade com SQLAlchemy
    app.config['SQLALCHEMY_DATABASE_URI'] = db_url.replace('postgres://', 'postgresql://', 1)
else:
    # Ambiente local: usa SQLite com um caminho absoluto
    # Garante que o caminho seja relativo ao diretório raiz do projeto
    instance_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'instance'))
    os.makedirs(instance_path, exist_ok=True)
    db_path = os.path.join(instance_path, 'tasks.db')
    app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{db_path}'
    print(f"INFO: Usando banco de dados SQLite em: {db_path}")

# --- Inicialização das Extensões ---
db.init_app(app)
jwt = JWTManager(app)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# --- Rotas para servir o Frontend ---
@app.route('/')
def serve_index():
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/login')
def serve_login():
    return send_from_directory(app.static_folder, 'login.html')

@app.route('/dashboard')
def serve_dashboard():
    return send_from_directory(app.static_folder, 'dashboard.html')

# --- Rotas da API ---
@app.route('/api/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        if not data or not all(k in data for k in ('name', 'email', 'password')):
            return jsonify({'message': 'Nome, email e senha são obrigatórios'}), 400
        user, message = create_user(data['name'], data['email'], data['password'])
        if user:
            return jsonify({'message': message, 'user': user.to_dict()}), 201
        else:
            return jsonify({'message': message}), 400
    except Exception as e:
        return jsonify({'message': f'Erro interno: {str(e)}'}), 500

@app.route('/api/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        if not data or not all(k in data for k in ('email', 'password')):
            return jsonify({'message': 'Email e senha são obrigatórios'}), 400
        user = authenticate_user(data['email'], data['password'])
        if user:
            user_id_str = str(user.id)
            access_token = create_access_token(identity=user_id_str)
            return jsonify({'message': 'Login realizado com sucesso', 'access_token': access_token, 'user': user.to_dict()}), 200
        else:
            return jsonify({'message': 'Email ou senha incorretos'}), 401
    except Exception as e:
        return jsonify({'message': f'Erro interno: {str(e)}'}), 500

@app.route('/api/tasks', methods=['GET'])
@jwt_required_custom
def get_tasks():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        tasks = Task.query.filter_by(user_id=user.id).order_by(Task.created_at.desc()).all()
        return jsonify({'tasks': [task.to_dict() for task in tasks]}), 200
    except Exception as e:
        return jsonify({'message': f'Erro ao buscar tarefas: {str(e)}'}), 500

@app.route('/api/tasks', methods=['POST'])
@jwt_required_custom
def create_task():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        data = request.get_json()
        if not data or not data.get('title'):
            return jsonify({'message': 'Título é obrigatório'}), 400
        task = Task(title=data['title'], description=data.get('description', ''), user_id=user.id)
        db.session.add(task)
        db.session.commit()
        return jsonify({'message': 'Tarefa criada com sucesso', 'task': task.to_dict()}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Erro ao criar tarefa: {str(e)}'}), 500

@app.route('/api/tasks/<int:task_id>', methods=['PUT'])
@jwt_required_custom
def update_task(task_id):
    try:
        user = get_current_user()
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        task = Task.query.filter_by(id=task_id, user_id=user.id).first()
        if not task:
            return jsonify({'message': 'Tarefa não encontrada'}), 404
        data = request.get_json()
        if not data or not data.get('title'):
            return jsonify({'message': 'Título é obrigatório'}), 400
        task.title = data['title']
        task.description = data.get('description', task.description)
        db.session.commit()
        return jsonify({'message': 'Tarefa atualizada com sucesso', 'task': task.to_dict()}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Erro ao atualizar tarefa: {str(e)}'}), 500

@app.route('/api/tasks/<int:task_id>', methods=['DELETE'])
@jwt_required_custom
def delete_task(task_id):
    try:
        user = get_current_user()
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        task = Task.query.filter_by(id=task_id, user_id=user.id).first()
        if not task:
            return jsonify({'message': 'Tarefa não encontrada'}), 404
        db.session.delete(task)
        db.session.commit()
        return jsonify({'message': 'Tarefa deletada com sucesso'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Erro ao deletar tarefa: {str(e)}'}), 500

@app.route('/api/user', methods=['GET'])
@jwt_required_custom
def get_user():
    try:
        user = get_current_user()
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        return jsonify({'user': user.to_dict()}), 200
    except Exception as e:
        return jsonify({'message': f'Erro ao buscar usuário: {str(e)}'}), 500

# --- Inicialização do Banco de Dados e Servidor ---
with app.app_context():
    db.create_all()

if __name__ == '__main__':
    # O host '0.0.0.0' torna o servidor acessível na rede local
    app.run(host='0.0.0.0', port=int(os.environ.get('PORT', 5000)), debug=True)
