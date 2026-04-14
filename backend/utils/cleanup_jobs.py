# utils/cleanup_jobs.py

from apscheduler.schedulers.background import BackgroundScheduler
from security.email_attack_tracker import email_tracker
# 💬 To enable IP cleanup:
# from security.email_attack_tracker import ip_tracker

def cleanup_blocked_emails(db):
    """Remove old blocked email records"""
    deleted = email_tracker.cleanup_old_records(db)
    print(f"🧹 Cleaned up {deleted} old blocked email records")

# 💬 OPTIONAL: IP cleanup (commented out)
# def cleanup_ip_logs(db):
#     """Remove old IP attack logs"""
#     deleted = ip_tracker.cleanup_old_logs(db)
#     print(f"🧹 Cleaned up {deleted} old IP attack logs")

# Run daily at 2 AM
scheduler = BackgroundScheduler()
scheduler.add_job(cleanup_blocked_emails, 'cron', hour=2)
# scheduler.add_job(cleanup_ip_logs, 'cron', hour=2)  # 💬 Uncomment to enable
scheduler.start()