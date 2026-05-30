# Database Design

## 1. Overview
The database schema is designed to work in two modes:
1. **SQLite Mode**: Default for local development, storing data in a local `database.sqlite` file.
2. **PostgreSQL Mode**: Default for production (Railway/Render deployment), supporting high-concurrency pools.

The abstraction layer dynamically handles data-type translations (such as Auto-Increment fields, Timestamp formats, and UUID functions).

---

## 2. Entity Relationship Diagram (ERD)

```
  +------------------+          +------------------------+
  |      USERS       |          |       COMPLAINTS       |
  +------------------+          +------------------------+
  | PK  id           |<----+    | PK  id                 |
  |     name         |     |    |     original_text      |
  |     email (UQ)   |     |    |     summary            |
  |     password_hash|     |    |     issue_type         |
  |     role         |     |    |     sub_category       |
  |     created_at   |     |    |     root_cause         |
  +------------------+     |    |     priority           |
           |               |    |     sentiment          |
           |               |    |     responsible_team   |
           |               |    |     next_action        |
           |               |    |     source             |
           | 1             |    |     status             |
           |               +---o| FK  assigned_to_user_id|
           |                    |     created_at         |
           |                    |     updated_at         |
           | 1                  +------------------------+
           |                                | 1
           |                                |
           +--------------+                 |
           |              |                 |
           | 1            v N               v N
           |          +------------------------+
           |          |        COMMENTS        |
           |          +------------------------+
           |          | PK  id                 |
           |          | FK  complaint_id       |
           +---------o| FK  user_id            |
                      |     comment_text       |
                      |     created_at         |
                      +------------------------+
```

---

## 3. Detailed Table Schema Definitions

### 3.1 `users` Table
Stores authentication details for agents, managers, and system auditors.
* **SQLite Syntax**:
  ```sql
  CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'agent',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  ```
* **PostgreSQL Syntax**:
  ```sql
  CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(50) NOT NULL DEFAULT 'agent',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  );
  ```

### 3.2 `complaints` Table
The core table containing unstructured feedback alongside AI-extracted cognitive fields.
* **SQLite Syntax**:
  ```sql
  CREATE TABLE IF NOT EXISTS complaints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      original_text TEXT NOT NULL,
      summary TEXT NOT NULL,
      issue_type TEXT NOT NULL,
      sub_category TEXT,
      root_cause TEXT,
      priority TEXT NOT NULL,
      sentiment TEXT NOT NULL,
      responsible_team TEXT NOT NULL,
      next_action TEXT,
      source TEXT NOT NULL DEFAULT 'text',
      status TEXT NOT NULL DEFAULT 'Open',
      assigned_to_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  ```
* **PostgreSQL Syntax**:
  ```sql
  CREATE TABLE IF NOT EXISTS complaints (
      id SERIAL PRIMARY KEY,
      original_text TEXT NOT NULL,
      summary TEXT NOT NULL,
      issue_type VARCHAR(100) NOT NULL,
      sub_category VARCHAR(100),
      root_cause TEXT,
      priority VARCHAR(50) NOT NULL,
      sentiment VARCHAR(50) NOT NULL,
      responsible_team VARCHAR(100) NOT NULL,
      next_action TEXT,
      source VARCHAR(50) NOT NULL DEFAULT 'text',
      status VARCHAR(50) NOT NULL DEFAULT 'Open',
      assigned_to_user_id INT REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  );
  ```

### 3.3 `comments` Table
Collaborative timeline notes added to complaints by agents and managers.
* **SQLite Syntax**:
  ```sql
  CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_id INTEGER REFERENCES complaints(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      comment_text TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  ```

---

## 4. Performance Tuning: Index Placements
To guarantee fast search response times when filtering dashboards containing tens of thousands of rows, the following indexes are generated during setup:

* **Index on Complaints Status**:
  `CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);`
* **Index on Complaints Priority**:
  `CREATE INDEX IF NOT EXISTS idx_complaints_priority ON complaints(priority);`
* **Index on Complaints Team**:
  `CREATE INDEX IF NOT EXISTS idx_complaints_team ON complaints(responsible_team);`
* **Index on Created Date**:
  `CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON complaints(created_at);`
