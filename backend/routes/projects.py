from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

import models
import schemas
from app.database import get_db
from core.auth import get_all_user, get_current_user, get_admin_user
from services.notification_helpers import (
    notify_project_created,
    get_project_team_members
)
from security.rate_limiter import limiter  # ✅ Rate limiter import
from fastapi import Request  # ✅ Import Request for rate limiting
router = APIRouter(prefix="/projects", tags=["Projects"])

@router.post("/", response_model=schemas.ProjectResponse)
@limiter.limit("20/minute")  # ✅ Add rate limiting
async def create_project(
    request: Request,  # ✅ Add this
    project: schemas.ProjectCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_admin_user)
):
    client_id = project.client_id if getattr(project, "client_id", None) else None

    db_project = models.Project(
        **project.dict(),
        owner_id=current_user.id,
        # client_id=client_id,  # 🆕 Optional client

    )
    db.add(db_project)
    db.commit()
    # 🔔 NOTIFICATION: Project created
    try:
        team_members = await get_project_team_members(db, db_project.id)
        if team_members:
            await notify_project_created(db, db_project, current_user, team_members)
    except Exception as e:
        print(f"Error sending project creation notification: {e}")
    db.refresh(db_project)
    return db_project

# @router.get("/", response_model=List[schemas.ProjectResponse])
# def get_projects(
#     db: Session = Depends(get_db),
#     current_user: models.User = Depends(get_all_user)
# ):
#     projects = db.query(models.Project).all()
#     return projects
@router.get("/", response_model=List[schemas.ProjectResponse])
def get_projects(
    skip: int = 0,
    limit: int = 10,  # default 10 at a time
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_all_user)
):
    query = db.query(models.Project)

    # Optional: order by created_at or id (if you want consistent ordering)
    # query = query.order_by(models.Project.created_at.desc())
    # or:
    # query = query.order_by(models.Project.id.desc())

    projects = (
        query
        .offset(skip)
        .limit(limit)
        .all()
    )
    return projects
@router.get("/{project_id}", response_model=schemas.ProjectResponse)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_all_user)
):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    return project

@router.put("/{project_id}", response_model=schemas.ProjectResponse)
def update_project(
    project_id: int,
    project_update: schemas.ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_admin_user)
):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    
    # Update only provided fields
    update_data = project_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(project, key, value)
    
    db.commit()
    db.refresh(project)
    return project

@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_admin_user)
):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    
    db.delete(project)
    db.commit()
    return {"message": "Project deleted successfully"}

@router.get("/{project_id}/report", response_model=schemas.ProjectReport)
def get_project_report(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    
    # Get all tasks for the project
    tasks = db.query(models.Task).filter(models.Task.project_id == project_id).all()
    
    # Calculate statistics
    task_report = {
        "total_tasks": len(tasks),
        "completed_tasks": len([t for t in tasks if t.status == models.TaskStatus.COMPLETED]),
        "in_progress_tasks": len([t for t in tasks if t.status == models.TaskStatus.IN_PROGRESS]),
        "testing_tasks": len([t for t in tasks if t.status in [models.TaskStatus.READY_FOR_TESTING, models.TaskStatus.TESTING]]),
        "tasks_by_status": {},
        "tasks_by_type": {}
    }
    
    # Count by status
    for status in models.TaskStatus:
        count = len([t for t in tasks if t.status == status])
        task_report["tasks_by_status"][status.value] = count
    
    # Count by type
    for task_type in models.TaskType:
        count = len([t for t in tasks if t.type == task_type])
        task_report["tasks_by_type"][task_type.value] = count
    
    # Calculate average completion time
    completed_tasks = [t for t in tasks if t.status == models.TaskStatus.COMPLETED and t.completed_at]
    if completed_tasks:
        total_time = sum([(t.completed_at - t.created_at).days for t in completed_tasks])
        task_report["average_completion_time"] = total_time / len(completed_tasks)
    else:
        task_report["average_completion_time"] = None
    
    # Get team members
    team_member_ids = set()
    for task in tasks:
        if task.assigned_to:
            team_member_ids.add(task.assigned_to)
        team_member_ids.add(task.created_by)
    
    team_members = db.query(models.User).filter(models.User.id.in_(team_member_ids)).all()
    
    return {
        "project": project,
        "task_report": task_report,
        "team_members": team_members
    }