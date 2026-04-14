# security/password_validator.py
import re
from fastapi import HTTPException, status
from security.security_config import security_config

class PasswordValidator:
    """Validates password strength and policy compliance"""
    
    @staticmethod
    def validate(password: str) -> bool:
        """
        Validate password against security policy
        
        Requirements:
        - Minimum 8 characters
        - At least one uppercase letter
        - At least one lowercase letter
        - At least one digit
        - At least one special character
        """
        errors = []
        
        # Check length
        if len(password) < security_config.PASSWORD_MIN_LENGTH:
            errors.append(f"Password must be at least {security_config.PASSWORD_MIN_LENGTH} characters")
        
        if len(password) > security_config.PASSWORD_MAX_LENGTH:
            errors.append(f"Password must not exceed {security_config.PASSWORD_MAX_LENGTH} characters")
        
        # Check for uppercase
        if security_config.PASSWORD_REQUIRE_UPPERCASE and not re.search(r"[A-Z]", password):
            errors.append("Password must contain at least one uppercase letter")
        
        # Check for lowercase
        if security_config.PASSWORD_REQUIRE_LOWERCASE and not re.search(r"[a-z]", password):
            errors.append("Password must contain at least one lowercase letter")
        
        # Check for digit
        if security_config.PASSWORD_REQUIRE_DIGIT and not re.search(r"\d", password):
            errors.append("Password must contain at least one digit")
        
        # Check for special character
        if security_config.PASSWORD_REQUIRE_SPECIAL and not re.search(r"[!@#$%^&*(),.?\":{}|<>]", password):
            errors.append("Password must contain at least one special character (!@#$%^&*(),.?\":{}|<>)")
        
        # Check for common weak passwords
        weak_passwords = ['password', '12345678', 'qwerty', 'admin123']
        if password.lower() in weak_passwords:
            errors.append("Password is too common. Please choose a stronger password")
        
        if errors:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"message": "Password validation failed", "errors": errors}
            )
        
        return True

# Create singleton instance
password_validator = PasswordValidator()