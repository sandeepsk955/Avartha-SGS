# security/file_validator.py
# import magic  # Disabled: python-magic requires libmagic (not available on Windows)
from pathlib import Path
from fastapi import HTTPException, UploadFile
from security.security_config import security_config
class FileValidator:
    """Validates uploaded screenshot/image files secure way"""
    
    @staticmethod
    async def validate_file(file: UploadFile) -> bool:
        # Ensure the uploaded file is not empty
        file.file.seek(0, 2)
        size = file.file.tell()
        file.file.seek(0)

        if size == 0:
            raise HTTPException(status_code=400, detail="Screenshot file is empty.")

        # File size rule
        if size > security_config.MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"Screenshot too large. Max size allowed: {security_config.MAX_FILE_SIZE // (1024*1024)}MB"
            )

        # Extension validation
        ext = Path(file.filename).suffix.lower()
        if ext not in security_config.ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Only image screenshots are allowed. Allowed: {', '.join(security_config.ALLOWED_EXTENSIONS)}"
            )

        # Validate MIME type using python-magic
        try:
            sample = await file.read(2048)
            mime = magic.from_buffer(sample, mime=True)
            await file.seek(0)
            
            if mime not in security_config.ALLOWED_MIME_TYPES:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid screenshot type. Detected MIME: {mime}"
                )
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Screenshot validation failed: {str(e)}")

        return True

    @staticmethod
    def sanitize_filename(filename: str) -> str:
        """Sanitize filename to prevent path traversal attacks"""
        filename = Path(filename).name  # Remove path
        filename = "".join(c for c in filename if c.isalnum() or c in "._-")
        return filename

# Create singleton instance
file_validator = FileValidator()