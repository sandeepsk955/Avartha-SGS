# routes_user_stories.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
import models, schemas
from app.database import get_db
from core.auth import get_current_user
from services import calendar_service
from datetime import timedelta

# 🔔 Notification imports
from services.notification_helpers import (
    notify_user_story_created,
    notify_user_story_approved,
    notify_user_story_rejected,
    get_product_owner,
    get_scrum_master
)

router = APIRouter(prefix="/user-stories", tags=["User Stories"])

def require_po(current_user: models.User = Depends(get_current_user)):
    if current_user.role not in [models.UserRole.PRODUCT_OWNER, models.UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Only Product Owner or Admin allowed")
    return current_user

@router.post("/", response_model=schemas.UserStoryResponse)
async def create_story(
    story: schemas.UserStoryCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    project = db.query(models.Project).filter(models.Project.id == story.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    db_story = models.UserStory(
        **story.dict(),
        created_by=user.id,
        approval_status="pending"
    )
    db.add(db_story)
    db.commit()
    # 🔔 NOTIFICATION: New user story created - notify Product Owner for approval
    product_owner_id = await get_product_owner(db, story.project_id)
    print("Product Owner ID:", product_owner_id)
    if product_owner_id and product_owner_id != user.id:
        print("Sending notification to Product Owner")
        await notify_user_story_created(db, db_story, user, product_owner_id)
    db.refresh(db_story)
    # Create calendar event for user story (non-blocking)
    try:
        start_dt = getattr(db_story, 'start_date', db_story.created_at if hasattr(db_story, 'created_at') else datetime.utcnow())
        end_dt = start_dt + timedelta(days=1)
        payload = schemas.CalendarCreate(
            event_title=f"User Story: {db_story.title}",
            event_description=getattr(db_story, 'description', None),
            event_type=schemas.CalendarEventType.USER_STORY,
            start_datetime=start_dt,
            end_datetime=end_dt,
            project_id=db_story.project_id,
            user_story_id=db_story.id,
        )
        calendar_service.create_event(db=db, current_user=user, payload=payload)
    except Exception as e:
        print(f"Warning: failed to create calendar event for user story {db_story.id}: {e}")

    return db_story

@router.get("/", response_model=list[schemas.UserStoryResponse])
def list_stories(
    project_id: int | None = None,
    epic_id: int | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    q = db.query(models.UserStory)
    if project_id: q = q.filter(models.UserStory.project_id == project_id)
    if epic_id: q = q.filter(models.UserStory.epic_id == epic_id)
    if status: q = q.filter(models.UserStory.approval_status == status)
    return q.order_by(models.UserStory.created_at.desc()).all()

@router.put("/{story_id}", response_model=schemas.UserStoryResponse)
def update_story(
    story_id: int,
    data: schemas.UserStoryUpdate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    s = db.query(models.UserStory).filter(models.UserStory.id == story_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="User story not found")
    for k, v in data.dict(exclude_unset=True).items():
        setattr(s, k, v)
    db.commit()
    db.refresh(s)

    # Sync calendar event for user story (non-blocking)
    try:
        cal_event = db.query(models.CalendarAvarta).filter(models.CalendarAvarta.user_story_id == s.id).first()
        if cal_event:
            update_payload = schemas.CalendarUpdate(
                event_title=f"User Story: {s.title}",
                event_description=getattr(s, 'description', None),
                start_datetime=getattr(s, 'start_date', s.created_at if hasattr(s, 'created_at') else datetime.utcnow()),
                end_datetime=(getattr(s, 'end_date', None) or (getattr(s, 'start_date', None) or s.created_at) + timedelta(days=1)),
            )
            calendar_service.update_event(db, cal_event.calendar_id, update_payload)
        else:
            start_dt = getattr(s, 'start_date', s.created_at if hasattr(s, 'created_at') else datetime.utcnow())
            end_dt = start_dt + timedelta(days=1)
            payload = schemas.CalendarCreate(
                event_title=f"User Story: {s.title}",
                event_description=getattr(s, 'description', None),
                event_type=schemas.CalendarEventType.USER_STORY,
                start_datetime=start_dt,
                end_datetime=end_dt,
                project_id=s.project_id,
                user_story_id=s.id,
            )
            calendar_service.create_event(db=db, current_user=user, payload=payload)
    except Exception as e:
        print(f"Warning: calendar sync failed for user story {s.id}: {e}")

    return s

@router.post("/{story_id}/approve", response_model=schemas.UserStoryResponse)
async def approve_story(
    story_id: int,
    db: Session = Depends(get_db),
    po: models.User = Depends(require_po)
):
    s = db.query(models.UserStory).filter(models.UserStory.id == story_id).first()
    if not s: raise HTTPException(status_code=404, detail="User story not found")
    s.approval_status = "approved"
    s.approved_by = po.id
    s.approval_date = datetime.utcnow()
    s.rejection_reason = None
    db.commit(); 
     # 🔔 NOTIFICATION: User story approved
    scrum_master_id = await get_scrum_master(db, s.project_id)
    notify_users = [s.created_by]
    if scrum_master_id and scrum_master_id != s.created_by:
        notify_users.append(scrum_master_id)
    await notify_user_story_approved(db, s, po, notify_users)
    
    db.refresh(s)
    
   
    return s

@router.post("/{story_id}/reject", response_model=schemas.UserStoryResponse)
async def reject_story(
    story_id: int,
    reason: dict,
    db: Session = Depends(get_db),
    po: models.User = Depends(require_po)
):
    s = db.query(models.UserStory).filter(models.UserStory.id == story_id).first()
    if not s: raise HTTPException(status_code=404, detail="User story not found")
    s.approval_status = "rejected"
    s.approved_by = po.id
    s.approval_date = datetime.utcnow()
    s.rejection_reason = reason.get("reason")
    db.commit(); 
    # 🔔 NOTIFICATION: User story rejected
    scrum_master_id = await get_scrum_master(db, s.project_id)
    notify_users = [s.created_by]
    if scrum_master_id and scrum_master_id != s.created_by:
        notify_users.append(scrum_master_id)
    await notify_user_story_rejected(db, s, po, notify_users, reason.get("reason", ""))
    
    db.refresh(s)
    
    
    return s