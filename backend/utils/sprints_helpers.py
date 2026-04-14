# Add these to your sprints.py or create sprints_helpers.py

from models import SprintTaskTester, User, UserRole
from sqlalchemy.orm import Session
from datetime import datetime

def snapshot_team_testers_for_task(db: Session, sprint_id: int, task_id: int, assigned_user_id: int):
    """
    Create snapshot of team testers when task is added to sprint.
    """
    if not assigned_user_id:
        return []
    print(sprint_id, task_id, assigned_user_id)
    # Get assigned user's team
    assigned_user = db.query(User).filter(User.id == assigned_user_id).first()
    if not assigned_user or not assigned_user.team_name:
        return []
    print(assigned_user.team_name)
    # Get all testers from same team
    testers = db.query(User).filter(
        User.role == UserRole.TESTER,
        User.team_name == assigned_user.team_name
    ).all()
    
    # Create snapshot records
    for tester in testers:
        print(tester.id)
        # Check if already exists
        existing = db.query(SprintTaskTester).filter(
            SprintTaskTester.sprint_id == sprint_id,
            SprintTaskTester.task_id == task_id,
            SprintTaskTester.tester_id == tester.id
        ).first()
        
        if not existing:
            snapshot = SprintTaskTester(
                sprint_id=sprint_id,
                task_id=task_id,
                tester_id=tester.id,
                assigned_at=datetime.utcnow()
            )
            db.add(snapshot)
    
    db.commit()
    return testers


def get_snapshotted_testers_for_task(db: Session, sprint_id: int, task_id: int):
    """
    Get snapshotted team testers for a task (historical).
    """
    snapshots = db.query(SprintTaskTester).filter(
        SprintTaskTester.sprint_id == sprint_id,
        SprintTaskTester.task_id == task_id
    ).all()
    
    testers = []
    for snapshot in snapshots:
        print("snapshot", snapshot.tester.team_name)
        if snapshot.tester:  # Tester might be deleted
            testers.append({
                "id": snapshot.tester.id,
                "name": snapshot.tester.name,
                "email": snapshot.tester.email,
                "team_name": snapshot.tester.team_name,
                "assigned_at": snapshot.assigned_at
            })
    print("testers", testers)
    return testers