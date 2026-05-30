# API Specifications (REST)

## 1. Authentication Configuration
All requests targeting protected `/api/` sub-endpoints must supply a valid JSON Web Token in the Authorization Header:
`Authorization: Bearer <JWT_TOKEN>`

---

## 2. API Endpoints Catalog

### 2.1 User Authentication

#### `POST /api/auth/register`
Creates a user account for a logistics staff member.
* **Payload**:
  ```json
  {
    "name": "Alex Mercer",
    "email": "alex.mercer@speedylogistics.com",
    "password": "SecurePassword123",
    "role": "operations"
  }
  ```
* **Response (201 Created)**:
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Alex Mercer",
      "email": "alex.mercer@speedylogistics.com",
      "role": "operations"
    }
  }
  ```

#### `POST /api/auth/login`
Validates credentials and yields a session token.
* **Payload**:
  ```json
  {
    "email": "alex.mercer@speedylogistics.com",
    "password": "SecurePassword123"
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Alex Mercer",
      "email": "alex.mercer@speedylogistics.com",
      "role": "operations"
    }
  }
  ```

---

### 2.2 Complaint Management (Protected Routes)

#### `POST /api/complaints/analyze`
Submits a raw text/email/whatsapp complaint. Triggers the Gemini analysis pipeline, saves it in the database, and returns the structured data.
* **Payload**:
  ```json
  {
    "content": "My shipment #9982 was supposed to arrive three days ago. Nobody from customer support has responded. The goods are urgently required for my business and I am losing money every day because of this delay.",
    "source": "WhatsApp"
  }
  ```
* **Response (201 Created)**:
  ```json
  {
    "success": true,
    "complaint": {
      "id": 42,
      "original_text": "My shipment #9982 was supposed to arrive three days ago...",
      "summary": "Customer reports shipment delay and lack of support response.",
      "issue_type": "Delivery Delay",
      "sub_category": "Late Shipment",
      "root_cause": "Transit delay",
      "priority": "High",
      "sentiment": "Frustrated",
      "responsible_team": "Operations",
      "next_action": "Contact transport partner immediately and provide ETA update to customer.",
      "source": "WhatsApp",
      "status": "Open",
      "created_at": "2026-05-30T15:00:00Z"
    }
  }
  ```

#### `GET /api/complaints`
Retrieves a filtered, searchable, sorted list of complaints.
* **Query Parameters**:
  - `status`: Filter by status (`Open`, `In Progress`, `Resolved`)
  - `priority`: Filter by priority (`Critical`, `High`, `Medium`, `Low`)
  - `team`: Filter by responsible team (`Operations`, `Customer Support`, etc.)
  - `search`: Match keyword in original text or summary
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "count": 1,
    "complaints": [
      {
        "id": 42,
        "summary": "Customer reports shipment delay...",
        "issue_type": "Delivery Delay",
        "priority": "High",
        "sentiment": "Frustrated",
        "responsible_team": "Operations",
        "status": "Open",
        "created_at": "2026-05-30T15:00:00Z"
      }
    ]
  }
  ```

#### `PATCH /api/complaints/:id`
Updates the status, assigned team, priority, or assigned user for a complaint.
* **Payload**:
  ```json
  {
    "status": "In Progress",
    "responsible_team": "Fleet Management",
    "priority": "Critical"
  }
  ```
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Complaint updated successfully",
    "complaint": {
      "id": 42,
      "status": "In Progress",
      "responsible_team": "Fleet Management",
      "priority": "Critical"
    }
  }
  ```

#### `GET /api/complaints/:id/suggest-resolution`
Invokes the Gemini cognitive RAG engine. Provides solution steps and drafts auto-replies.
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "suggestions": {
      "resolutionSteps": [
        "Verify container locator GPS coordinates via Fleet Tracking system.",
        "Contact dispatch officer at Transit Hub B to verify carrier shift schedule.",
        "Authorize immediate cargo cross-docking if prime carrier is delayed > 24 hours."
      ],
      "drafts": {
        "email": "Dear Customer,\n\nWe sincerely apologize for the delay regarding shipment #9982. We are coordinating with our operations dispatch team at Transit Hub B to verify the location of your container. We will provide an updated ETA within 2 hours.\n\nBest regards,\nCustomer Operations",
        "whatsapp": "Hi! We're sorry about the delay. 🚚 We are checking the tracking info with the transport partner immediately. We'll message you with an exact update in a few minutes!"
      }
    }
  }
  ```
