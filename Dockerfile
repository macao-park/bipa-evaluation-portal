FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PORT=10000
WORKDIR /app
RUN useradd --create-home --uid 10001 bipa && mkdir -p /app/data && chown bipa:bipa /app/data
COPY --chown=bipa:bipa server.py ./
COPY --chown=bipa:bipa public ./public
USER bipa
EXPOSE 10000
CMD ["python", "server.py"]
