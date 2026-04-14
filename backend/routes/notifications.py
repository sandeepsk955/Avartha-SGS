# notification_routes.py
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from core.auth import get_current_user  # Your auth dependency
from models import User
from schemas import NotificationResponse, NotificationStats
from services.notification_service import NotificationService, manager

router = APIRouter(prefix="/notifications", tags=["Notifications"])


# ============ WebSocket Endpoint ============
@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    token: str = Query(...),  # Pass token as query parameter
    db: Session = Depends(get_db)
):
    """
    WebSocket endpoint for real-time notifications
    Connect with: ws://localhost:8000/notifications/ws?token=YOUR_JWT_TOKEN
    """
    try:
        # Verify user from token
        user = await get_current_user_from_token(token, db)
        if not user:
            await websocket.close(code=4001, reason="Invalid token")
            return
        
        # Connect user
        await manager.connect(websocket, user.id)
        
        # Send initial connection confirmation
        await websocket.send_json({
            "type": "connection",
            "message": "Connected to notifications",
            "user_id": user.id
        })
        
        try:
            # Keep connection alive and listen for messages
            while True:
                data = await websocket.receive_text()
                # Handle any client messages if needed (e.g., ping/pong)
                if data == "ping":
                    await websocket.send_json({"type": "pong"})
        
        except WebSocketDisconnect:
            manager.disconnect(websocket, user.id)
    
    except Exception as e:
        print(f"WebSocket error: {e}")
        try:
            await websocket.close()
        except:
            pass


# routes/notifications.py

async def get_current_user_from_token(token: str, db: Session) -> Optional[User]:
    """Helper function to verify user from JWT token"""
    try:
        from jose import jwt, JWTError
        from security.security_config import security_config
        
        # Decode JWT token
        payload = jwt.decode(
            token,
            security_config.SECRET_KEY,
            algorithms=[security_config.ALGORITHM]
        )
        
        email: str = payload.get("sub")
        if email is None:
            return None
        
        # Get user from database
        user = db.query(User).filter(User.email == email).first()
        return user
        
    except JWTError:
        return None
    except Exception as e:
        print(f"Token verification error: {e}")
        return None

# ============ REST API Endpoints ============

@router.get("/", response_model=List[NotificationResponse])
async def get_notifications(
    skip: int = 0,
    limit: int = 50,
    unread_only: bool = False,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all notifications for current user"""
    notifications = NotificationService.get_user_notifications(
        db, current_user.id, skip, limit, unread_only
    )
    
    # Format notifications with additional details
    result = []
    for notif in notifications:
        details = NotificationService.get_notification_details(notif.type)
        result.append({
            **notif.__dict__,
            "color": details["color"],
            "icon": details["icon"],
            "timestamp": NotificationService.format_timestamp(notif.created_at)
        })
    
    return result


@router.get("/stats", response_model=NotificationStats)
async def get_notification_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get notification statistics"""
    stats = NotificationService.get_notification_stats(db, current_user.id)
    return stats


@router.get("/unread-count")
async def get_unread_count(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get count of unread notifications"""
    count = NotificationService.get_unread_count(db, current_user.id)
    return {"unread_count": count}


@router.patch("/{notification_id}/read")
async def mark_notification_as_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mark a single notification as read"""
    success = NotificationService.mark_as_read(db, notification_id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Notification marked as read"}


@router.patch("/read-all")
async def mark_all_notifications_as_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mark all notifications as read"""
    count = NotificationService.mark_all_as_read(db, current_user.id)
    return {"message": f"Marked {count} notifications as read"}


@router.delete("/{notification_id}")
async def delete_notification(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a notification"""
    success = NotificationService.delete_notification(db, notification_id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Notification deleted"}


@router.delete("/clear-all")
async def clear_all_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete all notifications for the current user"""
    count = NotificationService.delete_all_notifications(db, current_user.id)
    return {"message": f"Cleared {count} notifications"}


# ============ Helper Functions for Creating Notifications ============

async def notify_task_assigned(db: Session, task_id: int, assignee_id: int, task_title: str):
    """Send notification when task is assigned"""
    await NotificationService.create_notification(
        db=db,
        user_id=assignee_id,
        notification_type="task_assigned",
        title="New task assigned",
        message=f"You have been assigned to '{task_title}'",
        task_id=task_id
    )


async def notify_bug_reported(db: Session, bug_id: int, developer_ids: List[int], bug_title: str):
    """Send notification to developers when bug is reported"""
    for dev_id in developer_ids:
        await NotificationService.create_notification(
            db=db,
            user_id=dev_id,
            notification_type="bug_reported",
            title="Bug reported",
            message=f"New bug: {bug_title}",
            bug_id=bug_id
        )


async def notify_sprint_ending(db: Session, sprint_id: int, team_member_ids: List[int], sprint_name: str, days_left: int):
    """Send notification when sprint is ending soon"""
    for member_id in team_member_ids:
        await NotificationService.create_notification(
            db=db,
            user_id=member_id,
            notification_type="sprint_ending",
            title="Sprint ending soon",
            message=f"Sprint '{sprint_name}' ends in {days_left} days",
            sprint_id=sprint_id
        )