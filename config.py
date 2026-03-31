import os

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'school-management-secret-key'
    SQLALCHEMY_DATABASE_URI = 'postgresql://postgres:LION123@localhost/stdcrudlog'
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'static', 'uploads', 'students')
    MAX_CONTENT_LENGTH = 5 * 1024 * 1024  # 5 MB

    # pagination - change these two values to affect every table at once
    TABLE_PAGE_SIZE   = 3
    TABLE_PAGE_WINDOW = 2  # number of page buttons on each side of current page

    # gmail App Password:
    MAIL_SERVER        = 'smtp.gmail.com'
    MAIL_PORT          = 587
    MAIL_USE_TLS       = True
    MAIL_USERNAME      = 'williamsjac9985@gmail.com'  
    MAIL_PASSWORD      = 'jxsn dqfg nste wjnn'   # App password 
    MAIL_DEFAULT_SENDER = 'williamsjac9985@gmail.com'
