from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

import models, schemas
from app.database import get_db
from core.auth import get_all_user, get_current_user

# 🔔 Notification imports
from services.notification_helpers import (
    notify_feedback_received,
    get_scrum_master,     # now SYNC, returns List[int]
    get_product_owner,    # now SYNC, returns List[int]
)
from security.rate_limiter import limiter  # ✅ Rate limiter import
router = APIRouter(prefix="/client", tags=["Client Dashboard & Feedback"])

# Utility — ensure only clients can access
def ensure_client(current_user: models.User):
    if current_user.role != models.UserRole.CLIENT:
        raise HTTPException(status_code=403, detail="Access restricted to clients only")
    return current_user


# ----------------------------------------
# 🧩 1. Unified Client Dashboard
# ----------------------------------------
@router.get("/dashboard")
def get_client_dashboard(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    ensure_client(current_user)

    projects = db.query(models.Project).filter(models.Project.client_id == current_user.id).all()
    dashboard_data = []
    print("✅ Fetched projects for client dashboard:", projects, current_user.id)
    for p in projects:
        sprints = db.query(models.Sprint).filter(models.Sprint.project_id == p.id).all()
        active_sprint = (
            db.query(models.Sprint)
            .filter(models.Sprint.project_id == p.id, models.Sprint.status == "active")
            .first()
        )

        dashboard_data.append({
            "project": {
                "id": p.id,
                "title": p.title,
                "description": p.description,
                "start_date": p.start_date,
                "end_date": p.end_date,
            },
            "sprint_count": len(sprints),
            "active_sprint": {
                "id": active_sprint.id,
                "name": active_sprint.name,
                "start_date": active_sprint.start_date,
                "end_date": active_sprint.end_date,
            } if active_sprint else None,
        })

    return {"projects": dashboard_data}


# ----------------------------------------
# 🧩 2. Client Projects
# ----------------------------------------
@router.get("/projects", response_model=List[schemas.ProjectResponse])
def get_client_projects(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    ensure_client(current_user)
    return db.query(models.Project).filter(models.Project.client_id == current_user.id).all()


# ----------------------------------------
# 🧩 3. Client Sprints
# ----------------------------------------
@router.get("/sprints", response_model=List[schemas.SprintResponse])
def get_client_sprints(
    project_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    ensure_client(current_user)

    query = db.query(models.Sprint).join(models.Project).filter(
        models.Project.client_id == current_user.id
    )
    if project_id:
        query = query.filter(models.Sprint.project_id == project_id)
    return query.order_by(models.Sprint.start_date.desc()).all()


# ----------------------------------------
# 🧩 4. Client Feedback
# ----------------------------------------
@router.post("/feedback", response_model=schemas.FeedbackResponse)
@limiter.limit("10/minute")  # ✅ Prevent spam feedback
async def submit_feedback(
    request: Request,  # ✅ Add this
    feedback: schemas.FeedbackCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_all_user)
):
    ensure_client(current_user)

    db_feedback = models.Feedback(
        client_id=current_user.id,
        project_id=feedback.project_id,
        sprint_id=feedback.sprint_id,
        message=feedback.message,
        rating=feedback.rating,
        created_at=datetime.utcnow(),
    )
    db.add(db_feedback)
    db.commit()
    db.refresh(db_feedback)
    
    # 🔔 NOTIFICATION: Client feedback received
    try:
        # Now these are SYNC helpers returning List[int]
        scrum_master_ids = get_scrum_master(db, feedback.project_id)
        product_owner_ids = get_product_owner(db, feedback.project_id)

        notify_users_set = set()  # type: set[int]

        if scrum_master_ids:
            notify_users_set.update(scrum_master_ids)
        if product_owner_ids:
            notify_users_set.update(product_owner_ids)

        # Don't notify the client about their own feedback
        if current_user.id in notify_users_set:
            notify_users_set.remove(current_user.id)

        notify_users = list(notify_users_set)

        if notify_users:
            await notify_feedback_received(
                db,
                feedback.project_id,
                feedback.sprint_id,
                feedback.message,
                current_user.name,
                notify_users,
            )
    except Exception as e:
        print(f"Error sending feedback notification: {e}")
    
    return db_feedback


@router.get("/feedback", response_model=List[schemas.FeedbackResponse])
def get_my_feedbacks(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_all_user)
):
    ensure_client(current_user)

    feedbacks = (
        db.query(models.Feedback, models.Project.title, models.Sprint.name)
        .outerjoin(models.Project, models.Feedback.project_id == models.Project.id)
        .outerjoin(models.Sprint, models.Feedback.sprint_id == models.Sprint.id)
        .filter(models.Feedback.client_id == current_user.id)
        .order_by(models.Feedback.created_at.desc())
        .all()
    )

    return [
        schemas.FeedbackResponse(
            id=f.Feedback.id,
            message=f.Feedback.message,
            rating=f.Feedback.rating,
            created_at=f.Feedback.created_at,
            client_name=current_user.name,
            project_title=f.title,
            sprint_name=f.name,
        )
        for f in feedbacks
    ]


# ----------------------------------------
# 🧩 5. Admin / Product Owner - View All Feedbacks
# ----------------------------------------
@router.get("/all-feedbacks", response_model=List[schemas.FeedbackResponse])
def get_all_feedbacks(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    if current_user.role not in [models.UserRole.ADMIN, models.UserRole.PRODUCT_OWNER]:
        raise HTTPException(status_code=403, detail="Access restricted")

    feedbacks = (
        db.query(
            models.Feedback,
            models.Project.title.label("project_title"),
            models.User.name.label("client_name"),
            models.Sprint.name.label("sprint_name"),
        )
        .join(models.Project, models.Feedback.project_id == models.Project.id)
        .join(models.User, models.Feedback.client_id == models.User.id)
        .outerjoin(models.Sprint, models.Feedback.sprint_id == models.Sprint.id)
        .order_by(models.Feedback.created_at.desc())
        .all()
    )

    return [
        schemas.FeedbackResponse(
            id=f.Feedback.id,
            message=f.Feedback.message,
            rating=f.Feedback.rating,
            created_at=f.Feedback.created_at,
            client_name=f.client_name,
            project_title=f.project_title,
            sprint_name=f.sprint_name,
        )
        for f in feedbacks
    ]
