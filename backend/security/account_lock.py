# security/account_lock.py

from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from models.models import User

class AccountLockService:
    """Manages account locking for failed login attempts"""
    
    MAX_ATTEMPTS = 5
    LOCKOUT_DURATION_MINUTES = 15
    RESET_ATTEMPTS_AFTER_MINUTES = 5  # Reset counter if no attempts for 5 min
    
    @classmethod
    def is_account_locked(cls, user: User) -> bool:
        """Check if account is currently locked"""
        if not user.account_locked_until:
            return False
        
        # Check if lock period has expired
        if datetime.utcnow() >= user.account_locked_until:
            return False  # Lock expired
        
        return True  # Still locked
    
    @classmethod
    def get_lock_remaining_time(cls, user: User) -> int:
        """Get remaining lock time in seconds"""
        if not user.account_locked_until:
            return 0
        
        remaining = (user.account_locked_until - datetime.utcnow()).total_seconds()
        return max(0, int(remaining))
    
    @classmethod
    def record_failed_attempt(cls, user: User, db: Session) -> dict:
        """
        Record a failed login attempt
        Returns: dict with status and message
        """
        now = datetime.utcnow()
        
        # Reset attempts if last failure was more than 5 minutes ago
        if user.last_failed_login:
            time_since_last = (now - user.last_failed_login).total_seconds() / 60
            if time_since_last > cls.RESET_ATTEMPTS_AFTER_MINUTES:
                user.failed_login_attempts = 0
        
        # Increment failed attempts
        user.failed_login_attempts += 1
        user.last_failed_login = now
        
        # Check if should lock account
        if user.failed_login_attempts >= cls.MAX_ATTEMPTS:
            user.account_locked_until = now + timedelta(minutes=cls.LOCKOUT_DURATION_MINUTES)
            db.commit()
            
            return {
                "locked": True,
                "attempts": user.failed_login_attempts,
                "unlock_time": user.account_locked_until,
                "message": f"Account locked for {cls.LOCKOUT_DURATION_MINUTES} minutes due to too many failed login attempts."
            }
        
        db.commit()
        
        remaining_attempts = cls.MAX_ATTEMPTS - user.failed_login_attempts
        return {
            "locked": False,
            "attempts": user.failed_login_attempts,
            "remaining": remaining_attempts,
            "message": f"Invalid credentials. {remaining_attempts} attempts remaining."
        }
    
    @classmethod
    def reset_failed_attempts(cls, user: User, db: Session):
        """Reset failed attempts after successful login"""
        user.failed_login_attempts = 0
        user.account_locked_until = None
        user.last_failed_login = None
        db.commit()
    
    @classmethod
    def unlock_account(cls, user: User, db: Session):
        """Manually unlock account (admin function)"""
        user.failed_login_attempts = 0
        user.account_locked_until = None
        user.last_failed_login = None
        db.commit()

# Create singleton instance
account_lock = AccountLockService()