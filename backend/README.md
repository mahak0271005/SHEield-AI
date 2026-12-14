# SHEild AI — Backend (Spring Boot Modular Monolith)

Backend foundation for **SHEild AI**, an AI-powered personal safety and emergency assistance platform built with **Java 21 LTS**, **Spring Boot 4.2.0**, **PostgreSQL + pgvector**, **Flyway**, **Spring Security (HttpOnly JWT cookies)**, **WebSocket/STOMP**, and **Caffeine**.

> **Current Phase:** Stage 0 — Project structure and foundational configuration only.  
> Feature modules (`user`, `contact`, `emergency`, `location`, `journey`, `notification`, `ai`, `risk`, `dashboard`) will be implemented step by step after schema and API contracts are finalized.

## Prerequisites

- **Java 21 LTS** (e.g., Eclipse Temurin JDK 21) with `JAVA_HOME` configured
- **Maven 3.9+**
- **PostgreSQL 16/17 with `pgvector`** (or **Docker Desktop** to run `docker compose up -d`)

## Quick Start

1. **Configure environment variables:**
   ```powershell
   cd backend
   Copy-Item .env.example .env
   ```
   Update `.env` with your local PostgreSQL credentials and a random 32+ character `JWT_SECRET`.

2. **Start PostgreSQL with `pgvector` (Docker):**
   ```powershell
   docker compose up -d
   ```

3. **Run tests & verify build:**
   ```powershell
   mvn test
   ```

4. **Start the Spring Boot backend:**
   ```powershell
   mvn spring-boot:run
   ```
   Once PostgreSQL is running, Flyway runs `V1__enable_pgvector.sql` automatically and the health endpoint is available at `http://localhost:8080/actuator/health`.

