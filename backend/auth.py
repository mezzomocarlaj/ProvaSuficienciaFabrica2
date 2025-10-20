from functools import wraps
from flask import jsonify, request
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from flask_bcrypt import Bcrypt
from database import User, db

bcrypt = Bcrypt()

def hash_password(password):
    """Cria hash da senha"""
    return bcrypt.generate_password_hash(password).decode('utf-8')

def check_password(password_hash, password):
    """Verifica se a senha está correta"""
    return bcrypt.check_password_hash(password_hash, password)

def create_user(name, email, password):
    """Cria um novo usuário"""
    try:
        # Verifica se o email já existe
        if User.query.filter_by(email=email).first():
            return None, "Email já cadastrado"

        # Cria hash da senha
        password_hash = hash_password(password)

        # Cria o usuário
        user = User(
            name=name,
            email=email,
            password=password_hash
        )

        db.session.add(user)
        db.session.commit()

        return user, "Usuário criado com sucesso"

    except Exception as e:
        db.session.rollback()
        return None, f"Erro ao criar usuário: {str(e)}"

def authenticate_user(email, password):
    """Autentica o usuário"""
    user = User.query.filter_by(email=email).first()

    if user and check_password(user.password, password):
        return user

    return None

def jwt_required_custom(f):
    """Decorador personalizado para verificar JWT"""
    @wraps(f)
    def decorated(*args, **kwargs):
        try:
            verify_jwt_in_request()
            return f(*args, **kwargs)
        except Exception as e:
            return jsonify({'message': 'Token inválido', 'error': str(e)}), 401
    return decorated

def get_current_user():
    """Retorna o usuário atual baseado no JWT"""
    try:
        user_id_str = get_jwt_identity()
        user_id = int(user_id_str)
        user = User.query.get(user_id)
        return user
    except:
        return None
