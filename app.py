from flask import Flask, jsonify, redirect, url_for
from flask_login import LoginManager
from flask_mail import Mail

from config import Config
from models.user import db, User
from models.feedback import Feedback  # noqa: F401 ensures table is created

login_manager = LoginManager()
mail = Mail()


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    db.init_app(app)
    mail.init_app(app)

    login_manager.init_app(app)
    login_manager.login_view = 'auth.login'

    @app.context_processor
    def inject_app_config():
        return {
            'APP_CONFIG': {
                'TABLE_PAGE_SIZE'  : app.config.get('TABLE_PAGE_SIZE', 10),
                'TABLE_PAGE_WINDOW': app.config.get('TABLE_PAGE_WINDOW', 2),
            }
        }

    @login_manager.unauthorized_handler
    def unauthorized():
        from flask import request as req
        if req.path.startswith('/api/'):
            return jsonify({'error': 'Unauthorized', 'login_required': True}), 401
        return redirect(url_for('auth.login'))

    @login_manager.user_loader
    def load_user(user_id):
        return User.query.get(int(user_id))

    # Register blueprints — only runs once per app instance
    from routes.public  import public_bp
    from routes.auth    import auth_bp
    from routes.admin   import admin_bp
    from routes.teacher import teacher_bp
    from routes.student import student_bp

    app.register_blueprint(public_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(teacher_bp)
    app.register_blueprint(student_bp)

    return app


def run_migrations():
    migrations = [
        ("teachers", "photo",         "VARCHAR(300)"),
        ("students", "photo",         "VARCHAR(300)"),
        ("students", "parentname",    "VARCHAR(100)"),
        ("students", "parentphone",   "VARCHAR(20)"),
        ("students", "section",       "VARCHAR(10)"),
        ("students", "class_name",    "VARCHAR(100)"),
    ]
    conn = db.engine.connect()
    try:
        for table, column, col_type in migrations:
            result = conn.execute(db.text(
                "SELECT column_name FROM information_schema.columns "
                "WHERE table_name = :t AND column_name = :c"
            ), {"t": table, "c": column})
            if result.fetchone() is None:
                conn.execute(db.text(
                    "ALTER TABLE " + table + " ADD COLUMN " + column + " " + col_type
                ))
                conn.commit()
                print("Migration applied: added '" + column + "' to '" + table + "'")
    except Exception as e:
        print("Migration error: " + str(e))
    finally:
        conn.close()


def initialize_db():
    db.create_all()
    run_migrations()
    if not User.query.filter_by(email='admin@school.com').first():
        admin = User(name='Admin', email='admin@school.com', role='admin')
        admin.set_password('admin123')
        db.session.add(admin)
        db.session.commit()
        print("Admin created: admin@school.com / admin123")


# Create the app instance (used by Gunicorn: gunicorn app:app)
app = create_app()
app_context = app.app_context()
app_context.push()
try:
    initialize_db()
finally:
    app_context.pop()


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
