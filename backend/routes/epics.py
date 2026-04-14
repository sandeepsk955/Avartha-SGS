# routes_epics.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
import models
import schemas
from app.database import get_db
from core.auth import get_current_user

router = APIRouter(prefix="/epics", tags=["Epics"])

# Helper: Check if user can create epics (Product Owner or Admin)
def can_manage_epics(current_user: models.User = Depends(get_current_user)):
    if current_user.role not in [
        models.UserRole.PRODUCT_OWNER,
        models.UserRole.SCRUM_MASTER,
        models.UserRole.ADMIN
    ]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Product Owner, Scrum Master, or Admin can manage epics"
        )
    return current_user

# 1️⃣ CREATE Epic
@router.post("/", response_model=schemas.EpicResponse, status_code=status.HTTP_201_CREATED)
def create_epic(
    epic: schemas.EpicCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(can_manage_epics)
):
    """Create a new epic (Product Owner, Scrum Master, or Admin only)"""
    
    # Verify project exists
    project = db.query(models.Project).filter(models.Project.id == epic.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db_epic = models.Epic(
        name=epic.name,
        description=epic.description,
        # priority=epic.priority,
        # color=epic.color,
        project_id=epic.project_id,
        # created_by=current_user.id,
        # status=models.EpicStatus.PLANNED
    )
    
    db.add(db_epic)
    db.commit()
    db.refresh(db_epic)
    
    return db_epic

# # 2️⃣ GET ALL Epics (with filters)
# @router.get("/", response_model=List[schemas.EpicResponse])
# def get_epics(
#     project_id: int = None,
#     status: str = None,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """Get all epics with optional filters"""
    
#     query = db.query(models.Epic)
    
#     if project_id:
#         query = query.filter(models.Epic.project_id == project_id)
    
#     # if status:
#     #     try:
#     #         status_enum = models.EpicStatus(status)
#     #         query = query.filter(models.Epic.status == status_enum)
#     #     except ValueError:
#     #         raise HTTPException(status_code=400, detail="Invalid status")
    
#     epics = query.all()


    
#     # # Add user stories count for each epic
#     # for epic in epics:
#     #     epic.user_stories_count = db.query(models.UserStory).filter(
#     #         models.UserStory.epic_id == epic.id
#     #     ).count()
    
#     return epics

# routes_epics.py

@router.get("/", response_model=List[schemas.EpicResponse])
def get_epics(
    project_id: int = None,
    status: str = None,
    skip: int = 0,
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get epics with optional filters + pagination"""

    query = db.query(models.Epic)

    if project_id:
        query = query.filter(models.Epic.project_id == project_id)

    # if status:
    #     try:
    #         status_enum = models.EpicStatus(status)
    #         query = query.filter(models.Epic.status == status_enum)
    #     except ValueError:
    #         raise HTTPException(status_code=400, detail="Invalid status")

    # Optional: stable ordering (e.g. newest first)
    # query = query.order_by(models.Epic.id.desc())

    epics = (
        query
        .offset(skip)
        .limit(limit)
        .all()
    )

    return epics


# 3️⃣ GET Single Epic
@router.get("/{epic_id}", response_model=schemas.EpicResponse)
def get_epic(
    epic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get a single epic by ID"""
    
    epic = db.query(models.Epic).filter(models.Epic.id == epic_id).first()
    if not epic:
        raise HTTPException(status_code=404, detail="Epic not found")
    
    # Add user stories count
    epic.user_stories_count = db.query(models.UserStory).filter(
        models.UserStory.epic_id == epic_id
    ).count()
    
    return epic

# 4️⃣ UPDATE Epic
@router.put("/{epic_id}", response_model=schemas.EpicResponse)
def update_epic(
    epic_id: int,
    epic_update: schemas.EpicUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(can_manage_epics)
):
    """Update an epic"""
    
    epic = db.query(models.Epic).filter(models.Epic.id == epic_id).first()
    if not epic:
        raise HTTPException(status_code=404, detail="Epic not found")
    
    # Update fields
    for key, value in epic_update.dict(exclude_unset=True).items():
        setattr(epic, key, value)
    
    epic.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(epic)
    
    return epic

# 5️⃣ DELETE Epic
@router.delete("/{epic_id}")
def delete_epic(
    epic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(can_manage_epics)
):
    """Delete an epic (will also affect user stories linked to it)"""
    
    epic = db.query(models.Epic).filter(models.Epic.id == epic_id).first()
    if not epic:
        raise HTTPException(status_code=404, detail="Epic not found")
    
    # Check if there are user stories linked to this epic
    linked_stories = db.query(models.UserStory).filter(
        models.UserStory.epic_id == epic_id
    ).count()
    
    if linked_stories > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete epic with {linked_stories} linked user stories. Remove or reassign them first."
        )
    
    db.delete(epic)
    db.commit()
    
    return {"message": "Epic deleted successfully"}

# 6️⃣ GET Epic Statistics
@router.get("/{epic_id}/stats")
def get_epic_stats(
    epic_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get statistics for an epic"""
    
    epic = db.query(models.Epic).filter(models.Epic.id == epic_id).first()
    if not epic:
        raise HTTPException(status_code=404, detail="Epic not found")
    
    total_stories = db.query(models.UserStory).filter(
        models.UserStory.epic_id == epic_id
    ).count()
    
    approved_stories = db.query(models.UserStory).filter(
        models.UserStory.epic_id == epic_id,
        models.UserStory.approval_status == "approved"
    ).count()
    
    pending_stories = db.query(models.UserStory).filter(
        models.UserStory.epic_id == epic_id,
        models.UserStory.approval_status == "pending"
    ).count()
    
    rejected_stories = db.query(models.UserStory).filter(
        models.UserStory.epic_id == epic_id,
        models.UserStory.approval_status == "rejected"
    ).count()
    
    # Calculate total effort points
    total_effort = db.query(models.UserStory).filter(
        models.UserStory.epic_id == epic_id
    ).with_entities(
        db.func.sum(models.UserStory.effort_points)
    ).scalar() or 0
    
    return {
        "epic_id": epic_id,
        "epic_name": epic.name,
        "total_stories": total_stories,
        "approved_stories": approved_stories,
        "pending_stories": pending_stories,
        "rejected_stories": rejected_stories,
        "total_effort_points": total_effort
    }