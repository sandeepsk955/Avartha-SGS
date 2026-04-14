# security/email_attack_tracker.py

from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from fastapi import HTTPException

class EmailAttackTracker:
    """
    Track failed login attempts for non-existent emails
    Prevents account enumeration and brute force attacks
    """
    
    MAX_ATTEMPTS = 3  # Block after 3 attempts
    BLOCK_DURATION_MINUTES = 15  # Block for 15 minutes
    TRACKING_WINDOW_MINUTES = 5  # Count attempts in last 5 minutes
    
    @classmethod
    def is_email_blocked(cls, email: str, db: Session) -> bool:
        """Check if this email is currently blocked"""
        from models.models import BlockedEmail
        
        # Check if there's an active block
        blocked = db.query(BlockedEmail).filter(
            BlockedEmail.email == email.lower(),
            BlockedEmail.blocked_until > datetime.utcnow(),
            BlockedEmail.is_blocked == True
        ).first()
        
        return blocked is not None
    
    @classmethod
    def get_block_remaining_time(cls, email: str, db: Session) -> int:
        """Get remaining block time in seconds"""
        from models.models import BlockedEmail
        
        blocked = db.query(BlockedEmail).filter(
            BlockedEmail.email == email.lower(),
            BlockedEmail.blocked_until > datetime.utcnow(),
            BlockedEmail.is_blocked == True
        ).first()
        
        if not blocked:
            return 0
        
        remaining = (blocked.blocked_until - datetime.utcnow()).total_seconds()
        return max(0, int(remaining))
    
    @classmethod
    def record_failed_attempt(cls, email: str, ip: str, db: Session) -> dict:
        """
        Record a failed login attempt for non-existent email
        Returns: dict with status and block info
        """
        from models.models import BlockedEmail
        
        email_lower = email.lower()
        now = datetime.utcnow()
        cutoff = now - timedelta(minutes=cls.TRACKING_WINDOW_MINUTES)
        
        # Count recent attempts for this email
        recent_attempts = db.query(BlockedEmail).filter(
            BlockedEmail.email == email_lower,
            BlockedEmail.created_at >= cutoff,
            BlockedEmail.is_blocked == False  # Count only attempt logs, not block records
        ).count()
        
        # Create attempt log
        attempt_log = BlockedEmail(
            email=email_lower,
            ip_address=ip,
            created_at=now,
            is_blocked=False
        )
        db.add(attempt_log)
        
        # Check if should block
        if recent_attempts >= cls.MAX_ATTEMPTS - 1:  # -1 because we just added one
            # Block this email
            blocked_until = now + timedelta(minutes=cls.BLOCK_DURATION_MINUTES)
            
            block_record = BlockedEmail(
                email=email_lower,
                ip_address=ip,
                created_at=now,
                blocked_until=blocked_until,
                is_blocked=True
            )
            db.add(block_record)
            db.commit()
            
            return {
                "blocked": True,
                "attempts": recent_attempts + 1,
                "blocked_until": blocked_until,
                "message": f"Too many failed login attempts. Email blocked for {cls.BLOCK_DURATION_MINUTES} minutes."
            }
        
        db.commit()
        
        remaining = cls.MAX_ATTEMPTS - (recent_attempts + 1)
        return {
            "blocked": False,
            "attempts": recent_attempts + 1,
            "remaining": remaining,
            "message": f"Invalid credentials. {remaining} attempts remaining before temporary block."
        }
    
    @classmethod
    def cleanup_old_records(cls, db: Session) -> int:
        """Remove old email block records (run periodically)"""
        from models.models import BlockedEmail
        
        cutoff = datetime.utcnow() - timedelta(days=7)
        deleted = db.query(BlockedEmail).filter(
            BlockedEmail.created_at < cutoff
        ).delete()
        db.commit()
        return deleted

# Create singleton
email_tracker = EmailAttackTracker()


# ════════════════════════════════════════════════════════════════════
# 💬 COMMENTED OUT: IP-based blocking (for future enterprise use)
# ════════════════════════════════════════════════════════════════════
"""
class IPAttackTracker:
    '''
    Track and block malicious IPs (entire organizations)
    ⚠️ WARNING: Use with caution in enterprise environments!
    Blocking an IP can lock out entire offices/organizations.
    '''
    
    MAX_FAILED_ATTEMPTS = 20  # More lenient than per-email
    TRACKING_WINDOW_MINUTES = 15
    BAN_DURATION_MINUTES = 60
    
    @classmethod
    def is_ip_banned(cls, ip: str, db: Session) -> bool:
        '''Check if IP is currently banned'''
        from models.models import IPAttackLog
        
        banned = db.query(IPAttackLog).filter(
            IPAttackLog.ip_address == ip,
            IPAttackLog.banned_until > datetime.utcnow(),
            IPAttackLog.is_banned == True
        ).first()
        
        return banned is not None
    
    @classmethod
    def record_failed_login(cls, ip: str, email: str, db: Session):
        '''Record a failed login attempt from this IP'''
        from models.models import IPAttackLog
        
        cutoff = datetime.utcnow() - timedelta(minutes=cls.TRACKING_WINDOW_MINUTES)
        
        recent_attempts = db.query(IPAttackLog).filter(
            IPAttackLog.ip_address == ip,
            IPAttackLog.created_at >= cutoff
        ).count()
        
        log = IPAttackLog(
            ip_address=ip,
            attempted_email=email,
            created_at=datetime.utcnow(),
            is_banned=False
        )
        db.add(log)
        
        if recent_attempts >= cls.MAX_FAILED_ATTEMPTS:
            ban_log = IPAttackLog(
                ip_address=ip,
                attempted_email="[BANNED]",
                created_at=datetime.utcnow(),
                banned_until=datetime.utcnow() + timedelta(minutes=cls.BAN_DURATION_MINUTES),
                is_banned=True
            )
            db.add(ban_log)
            db.commit()
            
            raise HTTPException(
                status_code=403,
                detail={
                    "message": f"Too many failed login attempts. IP banned for {cls.BAN_DURATION_MINUTES} minutes.",
                    "banned_until": ban_log.banned_until.isoformat()
                }
            )
        
        db.commit()
    
    @classmethod
    def cleanup_old_logs(cls, db: Session):
        '''Remove old IP logs'''
        from models.models import IPAttackLog
        
        cutoff = datetime.utcnow() - timedelta(days=7)
        deleted = db.query(IPAttackLog).filter(
            IPAttackLog.created_at < cutoff
        ).delete()
        db.commit()
        return deleted

# To use IP tracking, uncomment this:
# ip_tracker = IPAttackTracker()
"""