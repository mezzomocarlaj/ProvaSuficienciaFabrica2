from flask import Flask, request, jsonify
from flask_jwt_extended import JWTManager, create_access_token, get_jwt_identity
from flask_cors import CORS
from datetime import timedelta
import os

from database import db, User, Task
from auth import create_user, authenticate_user, jwt_required_custom, get_current_user

def create_app():
    """Factory function para criar a aplicação Flask"""
    app = Flask(__name__)

    # Configurações
    app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
    app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', 'sqlite:///tasks.db')
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['JWT_SECRET_KEY'] = os.environ.get('JWT_SECRET_KEY', 'jwt-secret-change-in-production')
    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=24)

    # Inicializar extensões
    db.init_app(app)
    jwt = JWTManager(app)
    CORS(app)

    # Criar tabelas
    with app.app_context():
        db.create_all()

    # Rotas de autenticação
    @app.route('/api/register', methods=['POST'])
    def register():
        """Endpoint para registro de usuários"""
        try:
            data = request.get_json()

            if not data or not all(k in data for k in ('name', 'email', 'password')):
                return jsonify({'message': 'Nome, email e senha são obrigatórios'}), 400

            user, message = create_user(data['name'], data['email'], data['password'])

            if user:
                return jsonify({
                    'message': message,
                    'user': user.to_dict()
                }), 201
            else:
                return jsonify({'message': message}), 400

        except Exception as e:
            return jsonify({'message': f'Erro interno: {str(e)}'}), 500

    @app.route('/api/login', methods=['POST'])
    def login():
        """Endpoint para login de usuários"""
        try:
            data = request.get_json()

            if not data or not all(k in data for k in ('email', 'password')):
                return jsonify({'message': 'Email e senha são obrigatórios'}), 400

            user = authenticate_user(data['email'], data['password'])

            if user:
                user_id_str = str(user.id)
                access_token = create_access_token(identity=user_id_str)
                return jsonify({
                    'message': 'Login realizado com sucesso',
                    'access_token': access_token,
                    'user': user.to_dict()
                }), 200
            else:
                return jsonify({'message': 'Email ou senha incorretos'}), 401

        except Exception as e:
            return jsonify({'message': f'Erro interno: {str(e)}'}), 500

    # Rotas de tarefas (CRUD)
    @app.route('/api/tasks', methods=['GET'])
    @jwt_required_custom
    def get_tasks():
        """Listar tarefas do usuário"""
        try:
            user = get_current_user()
            if not user:
                return jsonify({'message': 'Usuário não encontrado'}), 404

            tasks = Task.query.filter_by(user_id=user.id).order_by(Task.created_at.desc()).all()

            return jsonify({
                'tasks': [task.to_dict() for task in tasks]
            }), 200

        except Exception as e:
            return jsonify({'message': f'Erro ao buscar tarefas: {str(e)}'}), 500

    @app.route('/api/tasks', methods=['POST'])
    @jwt_required_custom
    def create_task():
        """Criar nova tarefa"""
        try:
            user = get_current_user()
            if not user:
                return jsonify({'message': 'Usuário não encontrado'}), 404

            data = request.get_json()

            if not data or not data.get('title'):
                return jsonify({'message': 'Título é obrigatório'}), 400

            task = Task(
                title=data['title'],
                description=data.get('description', ''),
                user_id=user.id
            )

            db.session.add(task)
            db.session.commit()

            return jsonify({
                'message': 'Tarefa criada com sucesso',
                'task': task.to_dict()
            }), 201

        except Exception as e:
            db.session.rollback()
            return jsonify({'message': f'Erro ao criar tarefa: {str(e)}'}), 500

    @app.route('/api/tasks/<int:task_id>', methods=['PUT'])
    @jwt_required_custom
    def update_task(task_id):
        """Atualizar tarefa"""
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

            return jsonify({
                'message': 'Tarefa atualizada com sucesso',
                'task': task.to_dict()
            }), 200

        except Exception as e:
            db.session.rollback()
            return jsonify({'message': f'Erro ao atualizar tarefa: {str(e)}'}), 500

    @app.route('/api/tasks/<int:task_id>', methods=['DELETE'])
    @jwt_required_custom
    def delete_task(task_id):
        """Deletar tarefa"""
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
        """Obter dados do usuário atual"""
        try:
            user = get_current_user()
            if not user:
                return jsonify({'message': 'Usuário não encontrado'}), 404

            return jsonify({'user': user.to_dict()}), 200

        except Exception as e:
            return jsonify({'message': f'Erro ao buscar usuário: {str(e)}'}), 500

    @app.route('/')
    def index():
        """Rota inicial"""
        return jsonify({
            'message': 'API de Gerenciamento de Tarefas',
            'version': '1.0',
            'endpoints': {
                'POST /api/register': 'Registrar usuário',
                'POST /api/login': 'Login do usuário',
                'GET /api/tasks': 'Listar tarefas',
                'POST /api/tasks': 'Criar tarefa',
                'PUT /api/tasks/<id>': 'Atualizar tarefa',
                'DELETE /api/tasks/<id>': 'Deletar tarefa',
                'GET /api/user': 'Dados do usuário'
            }
        })

    return app

if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, host='0.0.0.0', port=5000)
