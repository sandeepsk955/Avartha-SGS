# routers/activity.py (New file)

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List, Optional
import models, schemas
from app.database import get_db
from core.auth import get_current_user

router = APIRouter(prefix="/activity", tags=["activity"])

@router.get("/task/{task_id}", response_model=List[schemas.ActivityLogResponse])
def get_task_activity(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get activity log for a specific task"""
    activities = db.query(models.ActivityLog).filter(
        models.ActivityLog.task_id == task_id
    ).order_by(models.ActivityLog.created_at.desc()).all()
    
    result = []
    for activity in activities:
        user = db.query(models.User).filter(models.User.id == activity.user_id).first()
        result.append({
            **activity.__dict__,
            "user_name": user.name if user else "Unknown"
        })
    
    return result

@router.get("/user/{user_id}", response_model=List[schemas.ActivityLogResponse])
def get_user_activity(
    user_id: int,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get activity log for a specific user"""
    activities = db.query(models.ActivityLog).filter(
        models.ActivityLog.user_id == user_id
    ).order_by(
        models.ActivityLog.created_at.desc()
    ).limit(limit).all()
    
    result = []
    for activity in activities:
        user = db.query(models.User).filter(models.User.id == activity.user_id).first()
        result.append({
            **activity.__dict__,
            "user_name": user.name if user else "Unknown"
        })
    
    return result