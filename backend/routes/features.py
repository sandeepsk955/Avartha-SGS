# routes_features.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
import models
import schemas
from app.database import get_db
from core.auth import get_current_user

router = APIRouter(prefix="/features", tags=["Features"])

# Helper: Check if user can manage features
def can_manage_features(current_user: models.User = Depends(get_current_user)):
    if current_user.role not in [
        models.UserRole.PRODUCT_OWNER,
        models.UserRole.SCRUM_MASTER,
        models.UserRole.ADMIN
    ]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Product Owner, Scrum Master, or Admin can manage features"
        )
    return current_user

# 1️⃣ CREATE Feature
@router.post("/", response_model=schemas.FeatureResponse, status_code=status.HTTP_201_CREATED)
def create_feature(
    feature: schemas.FeatureCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(can_manage_features)
):
    """Create a new feature"""
    
    # Verify project exists
    project = db.query(models.Project).filter(models.Project.id == feature.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Verify epic exists if provided
    if feature.epic_id:
        epic = db.query(models.Epic).filter(models.Epic.id == feature.epic_id).first()
        if not epic:
            raise HTTPException(status_code=404, detail="Epic not found")
        if epic.project_id != feature.project_id:
            raise HTTPException(status_code=400, detail="Epic must belong to the same project")
    
    db_feature = models.Feature(
        title=feature.title,
        description=feature.description,
        project_id=feature.project_id,
        epic_id=feature.epic_id,
        created_by=current_user.id
    )
    
    db.add(db_feature)
    db.commit()
    db.refresh(db_feature)
    
    return db_feature

# # 2️⃣ GET ALL Features (with filters)
# @router.get("/", response_model=List[schemas.FeatureResponse])
# def get_features(
#     project_id: int = None,
#     epic_id: int = None,
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_current_user)
# ):
#     """Get all features with optional filters"""
    
#     query = db.query(models.Feature)
    
#     if project_id:
#         query = query.filter(models.Feature.project_id == project_id)
    
#     if epic_id:
#         query = query.filter(models.Feature.epic_id == epic_id)
    
#     features = query.order_by(models.Feature.created_at.desc()).all()
    
#     # Add user stories count for each feature
#     for feature in features:
#         feature.user_stories_count = db.query(models.UserStory).filter(
#             models.UserStory.feature_id == feature.id
#         ).count()
    
#     return features
# 2️⃣ GET ALL Features (with filters + pagination)
@router.get("/", response_model=List[schemas.FeatureResponse])
def get_features(
    project_id: int = None,
    epic_id: int = None,
    skip: int = 0,
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get features with optional filters + pagination"""
    
    query = db.query(models.Feature)
    
    if project_id:
        query = query.filter(models.Feature.project_id == project_id)
    
    if epic_id:
        query = query.filter(models.Feature.epic_id == epic_id)
    
    features = (
        query
        .order_by(models.Feature.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    
    # Add user stories count for each feature in the current page
    for feature in features:
        feature.user_stories_count = db.query(models.UserStory).filter(
            models.UserStory.feature_id == feature.id
        ).count()
    
    return features
# 3️⃣ GET Single Feature
@router.get("/{feature_id}", response_model=schemas.FeatureResponse)
def get_feature(
    feature_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get a single feature by ID"""
    
    feature = db.query(models.Feature).filter(models.Feature.id == feature_id).first()
    if not feature:
        raise HTTPException(status_code=404, detail="Feature not found")
    
    # Add user stories count
    feature.user_stories_count = db.query(models.UserStory).filter(
        models.UserStory.feature_id == feature_id
    ).count()
    
    return feature

# 4️⃣ UPDATE Feature
@router.put("/{feature_id}", response_model=schemas.FeatureResponse)
def update_feature(
    feature_id: int,
    feature_update: schemas.FeatureUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(can_manage_features)
):
    """Update a feature"""
    
    feature = db.query(models.Feature).filter(models.Feature.id == feature_id).first()
    if not feature:
        raise HTTPException(status_code=404, detail="Feature not found")
    
    # If epic_id is being updated, verify it exists and belongs to same project
    if feature_update.epic_id is not None:
        if feature_update.epic_id != 0:  # 0 means removing epic
            epic = db.query(models.Epic).filter(models.Epic.id == feature_update.epic_id).first()
            if not epic:
                raise HTTPException(status_code=404, detail="Epic not found")
            if epic.project_id != feature.project_id:
                raise HTTPException(status_code=400, detail="Epic must belong to the same project")
    
    # Update fields
    for key, value in feature_update.dict(exclude_unset=True).items():
        setattr(feature, key, value)
    
    db.commit()
    db.refresh(feature)
    
    return feature

# 5️⃣ DELETE Feature
@router.delete("/{feature_id}")
def delete_feature(
    feature_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(can_manage_features)
):
    """Delete a feature"""
    
    feature = db.query(models.Feature).filter(models.Feature.id == feature_id).first()
    if not feature:
        raise HTTPException(status_code=404, detail="Feature not found")
    
    # Check if there are user stories linked to this feature
    linked_stories = db.query(models.UserStory).filter(
        models.UserStory.feature_id == feature_id
    ).count()
    
    if linked_stories > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete feature with {linked_stories} linked user stories. Remove or reassign them first."
        )
    
    db.delete(feature)
    db.commit()
    
    return {"message": "Feature deleted successfully"}

# 6️⃣ GET Feature Statistics
@router.get("/{feature_id}/stats")
def get_feature_stats(
    feature_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Get statistics for a feature"""
    
    feature = db.query(models.Feature).filter(models.Feature.id == feature_id).first()
    if not feature:
        raise HTTPException(status_code=404, detail="Feature not found")
    
    total_stories = db.query(models.UserStory).filter(
        models.UserStory.feature_id == feature_id
    ).count()
    
    approved_stories = db.query(models.UserStory).filter(
        models.UserStory.feature_id == feature_id,
        models.UserStory.approval_status == "approved"
    ).count()
    
    pending_stories = db.query(models.UserStory).filter(
        models.UserStory.feature_id == feature_id,
        models.UserStory.approval_status == "pending"
    ).count()
    
    rejected_stories = db.query(models.UserStory).filter(
        models.UserStory.feature_id == feature_id,
        models.UserStory.approval_status == "rejected"
    ).count()
    
    # Calculate total story points
    total_points = db.query(models.UserStory).filter(
        models.UserStory.feature_id == feature_id
    ).with_entities(
        db.func.sum(models.UserStory.story_points)
    ).scalar() or 0
    
    return {
        "feature_id": feature_id,
        "feature_title": feature.title,
        "total_stories": total_stories,
        "approved_stories": approved_stories,
        "pending_stories": pending_stories,
        "rejected_stories": rejected_stories,
        "total_story_points": total_points
    }