# security/security_logger.py
import logging
import sys
import io
from datetime import datetime
from typing import Optional

# Configure security logger
security_logger = logging.getLogger("security")
security_logger.setLevel(logging.INFO)

# File handler (use UTF-8)
file_handler = logging.FileHandler("security.log", encoding="utf-8")
file_handler.setLevel(logging.INFO)

# Console handler (wrap stdout with UTF-8 to avoid UnicodeEncodeError on Windows)
try:
    console_stream = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
except Exception:
    console_stream = sys.stdout
console_handler = logging.StreamHandler(stream=console_stream)
console_handler.setLevel(logging.WARNING)

# Formatter
formatter = logging.Formatter(
    '%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)
file_handler.setFormatter(formatter)
console_handler.setFormatter(formatter)

security_logger.addHandler(file_handler)
security_logger.addHandler(console_handler)

class SecurityLogger:
    """Centralized security event logging"""
    
    @staticmethod
    def log_login_success(email: str, ip: str):
        """Log successful login"""
        security_logger.info(f"✅ LOGIN SUCCESS - User: {email} | IP: {ip}")
    
    @staticmethod
    def log_login_failure(email: str, ip: str, reason: str = "Invalid credentials"):
        """Log failed login attempt"""
        security_logger.warning(f"❌ LOGIN FAILED - User: {email} | IP: {ip} | Reason: {reason}")
    
    @staticmethod
    def log_registration(email: str, ip: str):
        """Log new user registration"""
        security_logger.info(f"📝 NEW REGISTRATION - User: {email} | IP: {ip}")
    
    @staticmethod
    def log_password_change(email: str, ip: str):
        """Log password change"""
        security_logger.info(f"🔑 PASSWORD CHANGED - User: {email} | IP: {ip}")
    
    @staticmethod
    def log_unauthorized_access(email: Optional[str], ip: str, endpoint: str):
        """Log unauthorized access attempt"""
        security_logger.warning(f"🚫 UNAUTHORIZED ACCESS - User: {email or 'Anonymous'} | IP: {ip} | Endpoint: {endpoint}")
    
    @staticmethod
    def log_rate_limit_exceeded(ip: str, endpoint: str):
        """Log rate limit exceeded"""
        security_logger.warning(f"⚠️ RATE LIMIT EXCEEDED - IP: {ip} | Endpoint: {endpoint}")
    
    @staticmethod
    def log_suspicious_activity(email: Optional[str], ip: str, description: str):
        """Log suspicious activity"""
        security_logger.error(f"🔴 SUSPICIOUS ACTIVITY - User: {email or 'Anonymous'} | IP: {ip} | Description: {description}")

# Create singleton instance
security_log = SecurityLogger()