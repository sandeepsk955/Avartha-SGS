# Use official Python 3.10.13 base image
FROM python:3.10.13-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    libmagic1 \
    libmagic-dev \
    file \
&& rm -rf /var/lib/apt/lists/*

# Set working directory inside the container
WORKDIR /app
 
# Copy requirements first (for caching)
COPY requirements.txt .
 
# Install dependencies
RUN pip install --no-cache-dir -r requirements.txt
 
# Copy the entire project into the container
COPY . .
 
# Expose port (change if your app uses a different one)
EXPOSE 5012
 
# Default command to run the FastAPI app with auto-reload (development mode)
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "5012", "--reload", "--proxy-headers"]