# security/file_cleanup.py

import os
from datetime import datetime, timedelta
from sqlalchemy.orm import Session

def cleanup_orphaned_files(db: Session):
    """
    Remove files that are not referenced in database
    Run this periodically (e.g., daily cron job)
    """
    UPLOAD_DIR = "uploads/bugs"
    
    # Get all files in upload directory
    uploaded_files = set()
    for filename in os.listdir(UPLOAD_DIR):
        uploaded_files.add(filename)
    
    # Get all files referenced in database
    from models.models import Comment
    db_files = set()
    bugs = db.query(Comment).filter(Comment.attachment_url.isnot(None)).all()
    for bug in bugs:
        if bug.attachment_url:
            filename = bug.attachment_url.replace("/uploads/bugs/", "")
            db_files.add(filename)
    
    # Find orphaned files
    orphaned = uploaded_files - db_files
    
    # Delete orphaned files older than 7 days
    deleted_count = 0
    for filename in orphaned:
        file_path = os.path.join(UPLOAD_DIR, filename)
        file_age = datetime.now() - datetime.fromtimestamp(os.path.getmtime(file_path))
        
        if file_age > timedelta(days=7):
            try:
                os.remove(file_path)
                deleted_count += 1
                print(f"Deleted orphaned file: {filename}")
            except Exception as e:
                print(f"Error deleting {filename}: {e}")
    
    return deleted_count