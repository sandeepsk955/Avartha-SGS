
import datetime
import os
import dotenv
from fastapi import APIRouter, Depends, HTTPException, status, Request  # ✅ Import Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta
from typing import List

from security.password_validator import password_validator
from security.rate_limiter import limiter
from security.security_logger import security_log
from security.security_config import security_config
import models
import schemas
from app.database import get_db
from core.auth import (
    get_password_hash, 
    verify_password, 
    create_access_token, 
    get_current_user,
    get_admin_user,
    get_developer_user,
    get_all_user,
    get_admin_and_scrum_master_user,
)
from security.email_attack_tracker import email_tracker
# 💬 To enable IP tracking, uncomment:
# from security.email_attack_tracker import ip_tracker
from security.account_lock import account_lock
from jose import jwt
from dotenv import load_dotenv
from services.email_service import EmailService  # make sure this import exists

load_dotenv()

router = APIRouter(prefix="/auth", tags=["Authentication"])


from services.email_templates import EmailTemplates  # if you want to use a template



from dotenv import load_dotenv

load_dotenv()
APP_URL = os.getenv("APP_URL")

def generate_password_from_email(email: str) -> str:
    """
    Generate password from email address
    Example: bhaskar.kuchana@techoptima.ai -> Bhaskar@123
    """
    # Extract first part of email (before @)
    username = email.split('@')[0]
    
    # Take first name (before dot if exists)
    first_name = username.split('.')[0]
    
    # Capitalize first letter
    password = first_name.capitalize() + "@123"
    
    return password


@router.post("/register", response_model=schemas.UserResponse)
@limiter.limit(security_config.REGISTER_RATE_LIMIT)
async def register(request: Request, user: schemas.UserCreate, db: Session = Depends(get_db)):
    """
    Register a new user with auto-generated password
    """
    
    # Check if email already exists
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        security_log.log_suspicious_activity(
            user.email, 
            request.client.host, 
            "Duplicate registration attempt"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Generate password from email
    auto_generated_password = generate_password_from_email(user.email)
    
    # Validate the generated password (optional - if you want to ensure it meets requirements)
    try:
        password_validator.validate(auto_generated_password)
    except HTTPException as e:
        # If auto-generated password doesn't meet requirements, use a fallback
        auto_generated_password = generate_password_from_email(user.email) + "!"
    
    # Hash the password
    hashed_password = get_password_hash(auto_generated_password)
    
    # Create user
    db_user = models.User(
        email=user.email.lower(),
        name=user.name,
        password=hashed_password,
        role=user.role
    )
    
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    # Send welcome email with credentials
    try:
        email_data = {
            'user_name': user.name,
            'email': user.email.lower(),
            'password': auto_generated_password,
            'login_url': f"{APP_URL}/login",
            'role': user.role.value if hasattr(user.role, 'value') else str(user.role)
        }
        
        subject, plain_text, html_body = EmailTemplates.welcome_user(email_data)
        
        EmailService.send_email(
            subject=subject,
            body=plain_text,
            to_email=user.email.lower(),
            html_body=html_body
        )
        
        print(f"Welcome email sent to {user.email}")
    except Exception as e:
        print(f"Error sending welcome email to {user.email}: {e}")
        # Don't fail registration if email fails
    
    # Log successful registration
    security_log.log_registration(user.email, request.client.host)
    
    return db_user


# @router.post("/register", response_model=schemas.UserResponse)
# @limiter.limit(security_config.REGISTER_RATE_LIMIT)
# async def register(request: Request, user: schemas.UserCreate, db: Session = Depends(get_db)):
#     try:
#         password_validator.validate(user.password)
#     except HTTPException as e:
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST,
#             detail={
#                 "message": "Password validation failed",
#                 "errors": e.detail if isinstance(e.detail, list) else [e.detail]
#             }
#         )
    
#     db_user = db.query(models.User).filter(models.User.email == user.email).first()
#     if db_user:
#         security_log.log_suspicious_activity(
#             user.email, 
#             request.client.host, 
#             "Duplicate registration attempt"
#         )
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST,
#             detail="Email already registered"
#         )
    
#     hashed_password = get_password_hash(user.password)
#     db_user = models.User(
#         email=user.email.lower(),
#         name=user.name,
#         password=hashed_password,
#         role=user.role
#     )
#     db.add(db_user)
#     db.commit()
#     db.refresh(db_user)
    
#     security_log.log_registration(user.email, request.client.host)
    
#     return db_user

@router.post("/login", response_model=schemas.UserWithToken)
@limiter.limit("5/minute")
async def login(
    request: Request,
    form_data: OAuth2PasswordRequestForm = Depends(), 
    db: Session = Depends(get_db)
):
    """Login endpoint with email blocking for non-existent accounts"""
    
    client_ip = request.client.host
    email_lower = form_data.username.lower()
    
    # Check if email is blocked
    if email_tracker.is_email_blocked(email_lower, db):
        remaining_time = email_tracker.get_block_remaining_time(email_lower, db)
        minutes = remaining_time // 60
        seconds = remaining_time % 60
        
        security_log.log_suspicious_activity(
            email_lower,
            client_ip,
            f"Login attempt on blocked email ({remaining_time}s remaining)"
        )
        
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "message": f"This email is temporarily blocked. Try again in {minutes}m {seconds}s",
                "blocked_until": (datetime.datetime.utcnow() + timedelta(seconds=remaining_time)).isoformat(),
                "remaining_seconds": remaining_time
            }
        )
    
    # Find user
    user = db.query(models.User).filter(
        models.User.email == email_lower
    ).first()
    
    if not user:
        block_result = email_tracker.record_failed_attempt(email_lower, client_ip, db)
        security_log.log_login_failure(email_lower, client_ip)
        
        if block_result["blocked"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "message": block_result["message"],
                    "blocked_until": block_result["blocked_until"].isoformat(),
                    "attempts": block_result["attempts"]
                }
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={
                    "message": block_result["message"],
                    "attempts": block_result["attempts"],
                    "remaining": block_result["remaining"]
                },
                headers={"WWW-Authenticate": "Bearer"},
            )
    
    # Check account lock
    if account_lock.is_account_locked(user):
        remaining_time = account_lock.get_lock_remaining_time(user)
        minutes = remaining_time // 60
        seconds = remaining_time % 60
        
        security_log.log_suspicious_activity(
            user.email,
            client_ip,
            f"Login attempt on locked account ({remaining_time}s remaining)"
        )
        
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "message": f"Account locked. Try again in {minutes}m {seconds}s",
                "locked_until": user.account_locked_until.isoformat(),
                "remaining_seconds": remaining_time
            }
        )
    
    # Verify password
    if not verify_password(form_data.password, user.password):
        lock_result = account_lock.record_failed_attempt(user, db)
        
        security_log.log_login_failure(
            user.email, 
            client_ip,
            f"Attempt {lock_result['attempts']}/{account_lock.MAX_ATTEMPTS}"
        )
        
        if lock_result["locked"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "message": lock_result["message"],
                    "locked_until": lock_result["unlock_time"].isoformat(),
                    "attempts": lock_result["attempts"]
                }
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={
                    "message": lock_result["message"],
                    "attempts": lock_result["attempts"],
                    "remaining": lock_result["remaining"]
                },
                headers={"WWW-Authenticate": "Bearer"},
            )
    
    # SUCCESS - Reset failed attempts
    account_lock.reset_failed_attempts(user, db)
    
    # Create access token
    access_token_expires = timedelta(minutes=security_config.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email}, 
        expires_delta=access_token_expires
    )
    
    # Decode to get JTI
    decoded = jwt.decode(
        access_token, 
        security_config.SECRET_KEY, 
        algorithms=[security_config.ALGORITHM]
    )
    new_jti = decoded.get("jti")
    
    # Update user's current JTI
    user.current_jti = new_jti
    db.commit()
    
    # Log successful login
    security_log.log_login_success(user.email, client_ip)
    
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "role": user.role,
        "created_at": user.created_at,
        "team_name": user.team_name,  # ✅ Include team_name
        "access_token": access_token,
        "token_type": "bearer"
    }

# @router.post("/login", response_model=schemas.UserWithToken)
# @limiter.limit("5/minute")  # Rate limiting (per IP)
# async def login(
#     request: Request,
#     form_data: OAuth2PasswordRequestForm = Depends(), 
#     db: Session = Depends(get_db)
# ):
#     """Login endpoint with email blocking for non-existent accounts"""
    
#     client_ip = request.client.host
#     email_lower = form_data.username.lower()
    
#     # ════════════════════════════════════════════════════════════════
#     # 💬 OPTIONAL: IP-based blocking (commented out for enterprise)
#     # ════════════════════════════════════════════════════════════════
#     # if ip_tracker.is_ip_banned(client_ip, db):
#     #     raise HTTPException(
#     #         status_code=status.HTTP_403_FORBIDDEN,
#     #         detail="Your IP has been temporarily banned due to suspicious activity."
#     #     )
    
#     # ✅ CHECK 1: Is this email temporarily blocked?
#     if email_tracker.is_email_blocked(email_lower, db):
#         remaining_time = email_tracker.get_block_remaining_time(email_lower, db)
#         minutes = remaining_time // 60
#         seconds = remaining_time % 60
        
#         security_log.log_suspicious_activity(
#             email_lower,
#             client_ip,
#             f"Login attempt on blocked email ({remaining_time}s remaining)"
#         )
        
#         raise HTTPException(
#             status_code=status.HTTP_403_FORBIDDEN,
#             detail={
#                 "message": f"This email is temporarily blocked. Try again in {minutes}m {seconds}s",
#                 "blocked_until": (datetime.utcnow() + timedelta(seconds=remaining_time)).isoformat(),
#                 "remaining_seconds": remaining_time
#             }
#         )
    
#     # Find user
#     user = db.query(models.User).filter(
#         models.User.email == email_lower
#     ).first()
    
#     if not user:
#         # ✅ TRACK FAILED ATTEMPT FOR NON-EXISTENT EMAIL
#         block_result = email_tracker.record_failed_attempt(email_lower, client_ip, db)
        
#         # Log the attempt
#         security_log.log_login_failure(email_lower, client_ip)
        
#         # ════════════════════════════════════════════════════════════════
#         # 💬 OPTIONAL: Also track by IP (commented out)
#         # ════════════════════════════════════════════════════════════════
#         # ip_tracker.record_failed_login(client_ip, email_lower, db)
        
#         # Return appropriate error
#         if block_result["blocked"]:
#             raise HTTPException(
#                 status_code=status.HTTP_403_FORBIDDEN,
#                 detail={
#                     "message": block_result["message"],
#                     "blocked_until": block_result["blocked_until"].isoformat(),
#                     "attempts": block_result["attempts"]
#                 }
#             )
#         else:
#             raise HTTPException(
#                 status_code=status.HTTP_401_UNAUTHORIZED,
#                 detail={
#                     "message": block_result["message"],
#                     "attempts": block_result["attempts"],
#                     "remaining": block_result["remaining"]
#                 },
#                 headers={"WWW-Authenticate": "Bearer"},
#             )
    
#     # User exists - Check account lock
#     if account_lock.is_account_locked(user):
#         remaining_time = account_lock.get_lock_remaining_time(user)
#         minutes = remaining_time // 60
#         seconds = remaining_time % 60
        
#         security_log.log_suspicious_activity(
#             user.email,
#             client_ip,
#             f"Login attempt on locked account ({remaining_time}s remaining)"
#         )
        
#         raise HTTPException(
#             status_code=status.HTTP_403_FORBIDDEN,
#             detail={
#                 "message": f"Account locked. Try again in {minutes}m {seconds}s",
#                 "locked_until": user.account_locked_until.isoformat(),
#                 "remaining_seconds": remaining_time
#             }
#         )
    
#     # Verify password
#     if not verify_password(form_data.password, user.password):
#         # Record failed attempt for EXISTING account
#         lock_result = account_lock.record_failed_attempt(user, db)
        
#         # ════════════════════════════════════════════════════════════════
#         # 💬 OPTIONAL: Also track by IP (commented out)
#         # ════════════════════════════════════════════════════════════════
#         # ip_tracker.record_failed_login(client_ip, user.email, db)
        
#         # Log the failure
#         security_log.log_login_failure(
#             user.email, 
#             client_ip,
#             f"Attempt {lock_result['attempts']}/{account_lock.MAX_ATTEMPTS}"
#         )
        
#         # Return appropriate error
#         if lock_result["locked"]:
#             raise HTTPException(
#                 status_code=status.HTTP_403_FORBIDDEN,
#                 detail={
#                     "message": lock_result["message"],
#                     "locked_until": lock_result["unlock_time"].isoformat(),
#                     "attempts": lock_result["attempts"]
#                 }
#             )
#         else:
#             raise HTTPException(
#                 status_code=status.HTTP_401_UNAUTHORIZED,
#                 detail={
#                     "message": lock_result["message"],
#                     "attempts": lock_result["attempts"],
#                     "remaining": lock_result["remaining"]
#                 },
#                 headers={"WWW-Authenticate": "Bearer"},
#             )
    
#     # SUCCESS - Reset failed attempts
#     account_lock.reset_failed_attempts(user, db)
    
#     # Create access token
#     access_token_expires = timedelta(minutes=security_config.ACCESS_TOKEN_EXPIRE_MINUTES)
#     access_token = create_access_token(
#         data={"sub": user.email}, 
#         expires_delta=access_token_expires
#     )
    
#     # Decode to get JTI
#     decoded = jwt.decode(
#         access_token, 
#         security_config.SECRET_KEY, 
#         algorithms=[security_config.ALGORITHM]
#     )
#     new_jti = decoded.get("jti")
    
#     # Update user's current JTI
#     user.current_jti = new_jti
#     db.commit()
    
#     # Log successful login
#     security_log.log_login_success(user.email, client_ip)
    
#     return {
#         "id": user.id,
#         "email": user.email,
#         "name": user.name,
#         "role": user.role,
#         "created_at": user.created_at,
#         "access_token": access_token,
#         "token_type": "bearer"
#     }

@router.post("/logout")
async def logout(
    request: Request,
    current_user: models.User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Logout current session"""
    
    current_user.current_jti = None
    db.commit()
    
    security_log.log_login_success(
        current_user.email, 
        request.client.host, 
        # "Logged out"
    )
    
    return {"message": "Successfully logged out"}

@router.get("/clients", response_model=List[schemas.UserResponse])
def get_all_clients(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_admin_and_scrum_master_user)  # or restrict to admin if needed
):
    """Return only users with the role 'client'."""
    
    clients = db.query(models.User).filter(models.User.role == "client").all()
    
    if not clients:
        return []  # Return empty list (not an error)
    
    return clients

@router.get("/me", response_model=schemas.UserResponse)
def get_me(current_user: models.User = Depends(get_current_user)):
    return current_user


@router.get("/users", response_model=List[schemas.UserResponse])
def get_all_users(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_all_user)
):
    users = db.query(models.User).all()
    return users


@router.put("/profile", response_model=schemas.UserResponse)
@limiter.limit("10/minute")  # ✅ Add rate limiting
async def update_profile(
    request: Request,  # ✅ Add request parameter
    user_update: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Update current user's profile"""
    if user_update.password:
        password_validator.validate(user_update.password)
        user_update.password = get_password_hash(user_update.password)
        security_log.log_password_change(current_user.email, request.client.host)
    
    for key, value in user_update.dict(exclude_unset=True).items():
        if value is not None:
            setattr(current_user, key, value)
    
    db.commit()
    db.refresh(current_user)
    
    return current_user


@router.put("/users/{user_id}", response_model=schemas.UserResponse)
@limiter.limit("10/minute")
async def update_user(
    request: Request,
    user_id: int,
    user_update: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_admin_and_scrum_master_user)
):
    user = db.query(models.User).filter(models.User.id == user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if current_user.id == user.id and user_update.role and user_update.role != user.role:
        raise HTTPException(status_code=400, detail="You cannot change your own role")

    if user_update.name:
        user.name = user_update.name

    if user_update.email:
        exists = db.query(models.User).filter(
            models.User.email == user_update.email,
            models.User.id != user.id
        ).first()
        if exists:
            raise HTTPException(status_code=400, detail="Email already in use")
        user.email = user_update.email

    if user_update.password:
        user.password = get_password_hash(user_update.password)

    if user_update.role:
        user.role = user_update.role
    
    # ✅ Handle team_name update
    if hasattr(user_update, 'team_name'):
        user.team_name = user_update.team_name

    db.commit()
    db.refresh(user)

    return user


@router.delete("/users/{user_id}", response_model=schemas.UserDeleteResponse)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_admin_and_scrum_master_user)
):
    user = db.query(models.User).filter(models.User.id == user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if current_user.id == user.id:
        raise HTTPException(status_code=400, detail="You cannot delete yourself")

    db.delete(user)
    db.commit()

    return {"detail": "User deleted successfully"}


@router.post("/unlock-account/{user_id}")
async def unlock_account(
    user_id: int,
    current_user: models.User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):
    """Admin endpoint to manually unlock a locked account"""
    
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if not account_lock.is_account_locked(user):
        return {"message": "Account is not locked"}
    
    account_lock.unlock_account(user, db)
    
    security_log.log_suspicious_activity(
        user.email,
        "admin",
        f"Account manually unlocked by {current_user.email}"
    )
    
    return {
        "message": f"Account {user.email} has been unlocked",
        "unlocked_by": current_user.email
    }