# System Architecture

## 1. Architectural Design Overview
The system employs a decoupled, service-oriented architecture designed to handle high-throughput operations. The components are categorized into three layers: Presentation, Application, and Data/AI Foundation.

```mermaid
graph TD
    subgraph Presentation Layer [Next.js Web Client]
        Dashboard[Interactive Dashboard UI]
        Simulators[Ingestion Simulators: WhatsApp / Email]
        Details[Detail Drawer & AI Responder]
    end

    subgraph Application Layer [Node.js / Express Backend]
        API[REST HTTP Server]
        AuthSvc[JWT Auth Middleware]
        DbSvc[Unified Database Access Layer]
        AiSvc[Gemini API Service Wrapper]
    end

    subgraph AI & Data Foundation
        Gemini[Gemini API - 1.5/2.0 Flash]
        DB[Database Engine: SQLite / PostgreSQL]
    end

    Dashboard --> API
    Simulators --> API
    Details --> API
    API --> AuthSvc
    API --> DbSvc
    API --> AiSvc
    DbSvc --> DB
    AiSvc --> Gemini
```

---

## 2. Dynamic Workflow Sequence
The sequence below illustrates the automated pipeline, tracking a customer complaint from ingestion, through LLM structured analysis, db recording, and display updates.

```mermaid
sequenceDiagram
    autonumber
    actor Agent as Support Agent / Customer
    participant FE as Next.js Frontend
    participant BE as Express Backend
    participant AI as Gemini API
    participant DB as SQLite / PostgreSQL

    Agent->>FE: Submits Complaint (WhatsApp/Email/Text Form)
    FE->>BE: POST /api/complaints/analyze { content, source }
    Note over BE: Validate JWT Token & Request body
    BE->>AI: generateContent(Prompt + Text Complaint)
    Note over AI: Parse parameters, run structured parsing
    AI-->>BE: Returns JSON (IssueType, Priority, Sentiment, etc.)
    BE->>DB: INSERT INTO complaints (original, summary, category, status...)
    DB-->>BE: Return inserted complaint record
    BE-->>FE: Return 201 Created (Full Complaint Object)
    Note over FE: Redraw Metrics, update live feeds, show details drawer
    FE-->>Agent: Render updated dashboard and AI recommendations
```

---

## 3. Technology Stack Breakdown

### Frontend: Next.js & React SPA
* **State Management**: Built-in React contexts, hooks, and localStorage persistency for session credentials.
* **Component Styling**: Vanilla CSS custom variables layered with Tailwind CSS utilities.
* **Data Visualizations**: Recharts engine handling SVG-based responsive analytics.
* **UI Components**: Handcrafted styled interfaces offering tabs, cards, tables, modal overlays, notifications, and interactive toggles.

### Backend: Node.js & Express API
* **Router System**: Modular routers isolating authentication handlers from operational complaints.
* **Middleware Framework**: Enforces CORS headers, parses incoming JSON payloads, and handles token decryptions.
* **Error Controller**: Unified error handling mechanism translating validation failures, SQLite exceptions, and Gemini network latency issues into standardized REST responses.

### Database Layer: Adaptive DB Engine
* The DB access module dynamically targets either PostgreSQL or SQLite based on configuration variables.
* Incorporates structural migrations that auto-verify and build tables schema at system bootup.

### AI Integration: Prompt Engineering
* Utilizes Gemini API SDK (`@google/genai`).
* Enforces structural responses via system instructions and structured schemas (`responseMimeType: "application/json"`).
* Employs inline past-resolution caches (RAG) to generate immediate operational guidelines.
