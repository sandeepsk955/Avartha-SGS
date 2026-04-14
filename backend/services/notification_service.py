# notification_service.py
from sqlalchemy.orm import Session
from typing import List, Optional, Dict
from datetime import datetime, timedelta
from fastapi import WebSocket
import json

from models import Notification, NotificationType
from schemas import NotificationCreate, NotificationResponse

class ConnectionManager:
    """Manages WebSocket connections for real-time notifications"""
    
    def __init__(self):
        # Store active connections: {user_id: [websocket1, websocket2, ...]}
        self.active_connections: Dict[int, List[WebSocket]] = {}
    
    async def connect(self, websocket: WebSocket, user_id: int):
        """Accept a new WebSocket connection"""
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)
        print(f"✅ User {user_id} connected. Total connections: {len(self.active_connections[user_id])}")
    
    def disconnect(self, websocket: WebSocket, user_id: int):
        """Remove a WebSocket connection"""
        if user_id in self.active_connections:
            self.active_connections[user_id].remove(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
            print(f"❌ User {user_id} disconnected")
    
    async def send_personal_message(self, message: dict, user_id: int):
        """Send a message to a specific user's all connections"""
        if user_id in self.active_connections:
            disconnected = []
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    print(f"Error sending to user {user_id}: {e}")
                    disconnected.append(connection)
            
            # Clean up failed connections
            for conn in disconnected:
                self.active_connections[user_id].remove(conn)
    
    async def broadcast(self, message: dict):
        """Send message to all connected users"""
        for user_id, connections in self.active_connections.items():
            for connection in connections:
                try:
                    await connection.send_json(message)
                except:
                    pass

# Global WebSocket manager instance
manager = ConnectionManager()


class NotificationService:
    """Service for creating and managing notifications"""
    
    @staticmethod
    def get_notification_details(notification_type: str) -> dict:
        """Get color and icon based on notification type"""
        notification_config = {
            "task_assigned": {"color": "blue", "icon": "CheckSquare"},
            "task_updated": {"color": "blue", "icon": "CheckSquare"},
            "task_completed": {"color": "green", "icon": "CheckCircle"},
            "bug_reported": {"color": "red", "icon": "Bug"},
            "bug_fixed": {"color": "green", "icon": "CheckCircle"},
            "sprint_started": {"color": "amber", "icon": "Zap"},
            "sprint_ending": {"color": "amber", "icon": "Clock"},
            "sprint_completed": {"color": "green", "icon": "Target"},
            "feedback_received": {"color": "green", "icon": "MessageCircle"},
            "comment_added": {"color": "blue", "icon": "MessageSquare"},
            "user_story_approved": {"color": "green", "icon": "Check"},
            "user_story_rejected": {"color": "red", "icon": "X"},
            "deadline_approaching": {"color": "orange", "icon": "AlertCircle"},
            "mention": {"color": "purple", "icon": "AtSign"},
            "project_created": {"color": "blue", "icon": "Folder"},  # ⬅️ ADD THIS LINE
        }
        return notification_config.get(notification_type, {"color": "slate", "icon": "Bell"})
    
    @staticmethod
    def format_timestamp(created_at: datetime) -> str:
        """Format timestamp for display"""
        now = datetime.utcnow()
        diff = now - created_at
        
        if diff.seconds < 60:
            return "Just now"
        elif diff.seconds < 3600:
            minutes = diff.seconds // 60
            return f"{minutes} minute{'s' if minutes != 1 else ''} ago"
        elif diff.seconds < 86400:
            hours = diff.seconds // 3600
            return f"{hours} hour{'s' if hours != 1 else ''} ago"
        elif diff.days == 1:
            return "Yesterday"
        elif diff.days < 7:
            return f"{diff.days} days ago"
        else:
            return created_at.strftime("%b %d, %Y")
    
    @staticmethod
    async def create_notification(
        db: Session,
        user_id: int,
        notification_type: str,
        title: str,
        message: str,
        task_id: Optional[int] = None,
        project_id: Optional[int] = None,
        sprint_id: Optional[int] = None,
        bug_id: Optional[int] = None,
        user_story_id: Optional[int] = None
    ) -> Notification:
        """Create a new notification and send via WebSocket"""
        
        # Create notification in database
        notification = Notification(
            user_id=user_id,
            type=notification_type,
            title=title,
            message=message,
            task_id=task_id,
            project_id=project_id,
            sprint_id=sprint_id,
            bug_id=bug_id,
            user_story_id=user_story_id,
        )
        
        db.add(notification)
        db.commit()
        db.refresh(notification)
        
        # Get notification details
        details = NotificationService.get_notification_details(notification_type)
        
        # Prepare WebSocket message
        ws_message = {
            "id": notification.id,
            "type": notification_type,
            "title": title,
            "message": message,
            "timestamp": NotificationService.format_timestamp(notification.created_at),
            "read": False,
            "color": details["color"],
            "icon": details["icon"],
            "task_id": task_id,
            "project_id": project_id,
            "sprint_id": sprint_id,
            "bug_id": bug_id,
            "user_story_id": user_story_id,
        }
        
        # Send via WebSocket
        await manager.send_personal_message(ws_message, user_id)
        
        return notification
    
    @staticmethod
    def get_user_notifications(
        db: Session,
        user_id: int,
        skip: int = 0,
        limit: int = 50,
        unread_only: bool = False
    ) -> List[Notification]:
        """Get notifications for a user"""
        query = db.query(Notification).filter(Notification.user_id == user_id)
        
        if unread_only:
            query = query.filter(Notification.read == False)
        
        return query.order_by(Notification.created_at.desc()).offset(skip).limit(limit).all()
    
    @staticmethod
    def mark_as_read(db: Session, notification_id: int, user_id: int) -> bool:
        """Mark a notification as read"""
        notification = db.query(Notification).filter(
            Notification.id == notification_id,
            Notification.user_id == user_id
        ).first()
        
        if notification:
            notification.read = True
            notification.read_at = datetime.utcnow()
            db.commit()
            return True
        return False
    
    @staticmethod
    def mark_all_as_read(db: Session, user_id: int) -> int:
        """Mark all notifications as read for a user"""
        count = db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.read == False
        ).update({
            "read": True,
            "read_at": datetime.utcnow()
        })
        db.commit()
        return count
    
    @staticmethod
    def delete_notification(db: Session, notification_id: int, user_id: int) -> bool:
        """Delete a notification"""
        notification = db.query(Notification).filter(
            Notification.id == notification_id,
            Notification.user_id == user_id
        ).first()
        
        if notification:
            db.delete(notification)
            db.commit()
            return True
        return False
    
    @staticmethod
    def get_unread_count(db: Session, user_id: int) -> int:
        """Get count of unread notifications"""
        return db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.read == False
        ).count()
    
    @staticmethod
    def get_notification_stats(db: Session, user_id: int) -> dict:
        """Get notification statistics"""
        total = db.query(Notification).filter(Notification.user_id == user_id).count()
        unread = db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.read == False
        ).count()
        
        today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        today = db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.created_at >= today_start
        ).count()
        
        return {
            "total": total,
            "unread": unread,
            "today": today
        }