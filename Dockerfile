FROM node:22-bookworm-slim AS ui
WORKDIR /ui
COPY package*.json ./
RUN npm ci
COPY index.html *.config.js ./
COPY public public
COPY src src
ENV VITE_API_TIMEOUT_MS=100000
RUN npm run build

FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 POLARTWIN_ENVIRONMENT=production POLARTWIN_TIMESCALEDB_ENABLED=false
WORKDIR /service
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --create-home twin
COPY backend/alembic.ini backend/start.sh ./
COPY backend/app app
COPY backend/alembic alembic
COPY --from=ui /ui/dist web
USER twin
EXPOSE 8000
HEALTHCHECK --start-period=90s --interval=30s --timeout=6s CMD python -c "import os,urllib.request;urllib.request.urlopen('http://127.0.0.1:'+os.getenv('PORT','8000')+'/health',timeout=4)"
CMD ["sh","start.sh"]
