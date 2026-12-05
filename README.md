# Vantix AI — Plataforma Multi-Tenant de Soporte Técnico con Agente IA

Monorepo full-stack de **gestión de tickets y asistencia automatizada con IA**, diseñado con **NestJS**, **Prisma + PostgreSQL**, **Next.js**, **Docker Compose** (`Postgres + ChromaDB + Ollama`) y **guardrails anti-Prompt Injection**.

---

## Arquitectura y Stack

* **Backend (`api/`):** NestJS, TypeScript, Prisma ORM, PostgreSQL (`@prisma/adapter-pg`), Jest
* **Motor de IA Híbrido:**
  * **Principal:** Google Gemini (`@google/generative-ai` / `gemini-2.0-flash`)
  * **Respaldo Local:** Ollama (`OLLAMA_URL`) levantado en Docker para ejecución offline/privada
  * **Memoria Conversacional:** inyección automática de historial reciente del ticket
  * **Seguridad IA (`prompt-guard.ts`):** sanitización y bloqueo de intentos de *Prompt Injection* y fuga de *system prompt*
* **Frontend (`web/`):** Next.js (App Router) + React + TypeScript
* **Infraestructura (`docker-compose.yml`):** `postgres:15`, `chromadb/chroma`, `ollama/ollama`

---

## Inicio Rápido

### 1. Levantar infraestructura local (Postgres + ChromaDB + Ollama)
```bash
docker compose up -d
```

### 2. Configurar variables de entorno
```bash
cp api/.env.example api/.env
cp web/.env.example web/.env.local
```

### 3. Instalar dependencias, correr tests y levantar API
```bash
cd api
npm install
npx prisma generate
npm test
npm run start:dev
```

### 4. Levantar Frontend
```bash
cd web
npm install
npm run dev
```

---

## Documentación Adicional

* [Arquitectura del Sistema](./docs/ARCHITECTURE.md)
* [Modelo de Datos](./docs/DATA_MODEL.md)

---

## Autor

**Joaquín Gil Apesteguia** · [GitHub](https://github.com/joak1267) · [Portafolio](https://portafolio-joa-tech.vercel.app/)
