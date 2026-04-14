# routers/subtasks.py
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, aliased
from typing import List
import models, schemas
from app.database import get_db
from core.auth import get_current_user  # use whatever you use elsewhere
from services.notification_helpers import notify_task_updated
from services import calendar_service
from datetime import datetime, timedelta
import schemas
router = APIRouter(prefix="/subtasks", tags=["Subtasks"])

@router.post("/", response_model=schemas.SubTaskResponse)
async def create_subtask(
    subtask: schemas.SubTaskCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    # parent must exist
    parent = (
        db.query(models.Task)
        .filter(models.Task.id == subtask.parent_task_id)
        .first()
    )
    if not parent:
        raise HTTPException(status_code=404, detail="Parent task not found")

    db_subtask = models.SubTask(
        title=subtask.title,
        description=subtask.description,
        estimated_hours=subtask.estimated_hours,
        parent_task_id=subtask.parent_task_id,
        assigned_to=subtask.assigned_to,
        completed=False,
    )
    db.add(db_subtask)

    # optional: activity log
    db.add(
        models.ActivityLog(
            task_id=subtask.parent_task_id,
            user_id=current_user.id,
            action="subtask_created",
            description=f"Created subtask: {subtask.title}",
        )
    )

    db.commit()
    # 🔔 NOTIFICATION: Subtask created
    try:
        if parent.assigned_to and parent.assigned_to != current_user.id:
            await notify_task_updated(
                db, parent, current_user,
                f"Subtask created: {subtask.title}"
            )
    except Exception as e:
        print(f"Error sending subtask notification: {e}")
    db.refresh(db_subtask)
    # Create calendar event for subtask (non-blocking)
    try:
        start_dt = getattr(db_subtask, 'created_at', datetime.utcnow())
        end_dt = start_dt + timedelta(days=1)
        payload = schemas.CalendarCreate(
            event_title=f"Subtask: {db_subtask.title}",
            event_description=db_subtask.description or None,
            event_type=schemas.CalendarEventType.SUB_TASK,
            start_datetime=start_dt,
            end_datetime=end_dt,
            project_id=None,
            sprint_id=None,
            task_id=db_subtask.parent_task_id,
            sub_task_id=db_subtask.id,
            assigned_to=db_subtask.assigned_to,
        )
        calendar_service.create_event(db=db, current_user=current_user, payload=payload)
    except Exception as e:
        print(f"Warning: failed to create calendar event for subtask {db_subtask.id}: {e}")
    return db_subtask



@router.get("/task/{task_id}", response_model=List[schemas.SubTaskResponse])
def get_subtasks_for_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    # user for the *subtask* assignee
    SubtaskUser = aliased(models.User)
    # the parent task of this subtask
    ParentTask = aliased(models.Task)
    # user for the *parent task* assignee
    ParentTaskUser = aliased(models.User)

    rows = (
        db.query(
            models.SubTask,
            SubtaskUser.name.label("assigned_to_name"),
            ParentTask.assigned_to.label("parent_assigned_to"),
            ParentTaskUser.name.label("parent_assigned_to_name"),
        )
        # get subtask -> user
        .outerjoin(SubtaskUser, models.SubTask.assigned_to == SubtaskUser.id)
        # 👇 THIS is the important fix:
        # subtask.parent_task_id -> task.id
        .outerjoin(ParentTask, models.SubTask.parent_task_id == ParentTask.id)
        # optional: also get the name of the parent task's assignee
        .outerjoin(ParentTaskUser, ParentTask.assigned_to == ParentTaskUser.id)
        # get all subtasks under the task_id we were called with
        .filter(models.SubTask.parent_task_id == task_id)
        .order_by(models.SubTask.created_at.asc())
        .all()
    )

    results = []
    for subtask, subtask_user_name, parent_assigned_to, parent_assigned_to_name in rows:
        d = subtask.__dict__.copy()
        d.pop("_sa_instance_state", None)

        d["assigned_to_name"] = subtask_user_name
        d["parent_assigned_to"] = parent_assigned_to
        d["parent_assigned_to_name"] = parent_assigned_to_name
        results.append(d)

    return results


@router.put("/{subtask_id}", response_model=schemas.SubTaskResponse)
def update_subtask(
    subtask_id: int,
    subtask: schemas.SubTaskUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    db_subtask = db.query(models.SubTask).filter(models.SubTask.id == subtask_id).first()
    if not db_subtask:
      raise HTTPException(status_code=404, detail="Subtask not found")

    for k, v in subtask.dict(exclude_unset=True).items():
        setattr(db_subtask, k, v)

    # optional log
    db.commit()
    db.refresh(db_subtask)
    # Sync calendar event for subtask (non-blocking)
    try:
        cal_event = db.query(models.CalendarAvarta).filter(models.CalendarAvarta.sub_task_id == db_subtask.id).first()
        if cal_event:
            update_payload = schemas.CalendarUpdate(
                event_title=f"Subtask: {db_subtask.title}",
                event_description=db_subtask.description or None,
                start_datetime=getattr(db_subtask, 'updated_at', datetime.utcnow()),
                end_datetime=(getattr(db_subtask, 'updated_at', datetime.utcnow()) + timedelta(days=1)),
            )
            calendar_service.update_event(db, cal_event.calendar_id, update_payload)
        else:
            start_dt = getattr(db_subtask, 'created_at', datetime.utcnow())
            end_dt = start_dt + timedelta(days=1)
            payload = schemas.CalendarCreate(
                event_title=f"Subtask: {db_subtask.title}",
                event_description=db_subtask.description or None,
                event_type=schemas.CalendarEventType.SUB_TASK,
                start_datetime=start_dt,
                end_datetime=end_dt,
                task_id=db_subtask.parent_task_id,
                sub_task_id=db_subtask.id,
                assigned_to=db_subtask.assigned_to,
            )
            calendar_service.create_event(db=db, current_user=current_user, payload=payload)
    except Exception as e:
        print(f"Warning: calendar sync failed for subtask {db_subtask.id}: {e}")
    return db_subtask


@router.delete("/{subtask_id}")
def delete_subtask(
    subtask_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    db_subtask = db.query(models.SubTask).filter(models.SubTask.id == subtask_id).first()
    if not db_subtask:
        raise HTTPException(status_code=404, detail="Subtask not found")

    db.delete(db_subtask)
    db.commit()
    # Delete calendar event for subtask (non-blocking)
    try:
        cal_event = db.query(models.CalendarAvarta).filter(models.CalendarAvarta.sub_task_id == subtask_id).first()
        if cal_event:
            calendar_service.delete_event(db, cal_event.calendar_id)
    except Exception as e:
        print(f"Warning: failed to delete calendar event for subtask {subtask_id}: {e}")
    return {"message": "Subtask deleted"}


@router.get("/my", response_model=List[schemas.SubTaskResponse])
def get_my_subtasks(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Get all subtasks assigned to the current user (developer/tester).
    Useful for showing 'My Subtasks' in UI.
    """
    # join with parent task and project if you want more context
    subtasks = (
        db.query(models.SubTask)
        .filter(models.SubTask.assigned_to == current_user.id)
        .order_by(models.SubTask.created_at.desc())
        .all()
    )

    # OPTIONAL: if you want to include parent task / project name,
    # you can do it here, but for now we'll just return subtasks.
    return subtasks



