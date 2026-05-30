require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const db = require('./db');
const auth = require('./auth');
const gemini = require('./gemini');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and JSON parsing middlewares
const allowedOrigins = [
  'http://localhost:3000',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));
app.use((req, res, next) => {
  console.log(`📡 [API Request] ${req.method} ${req.url}`);
  next();
});
app.use(express.json());

/**
 * Health Probing
 */
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', database: db.isPostgres ? 'postgresql' : 'sqlite' });
});

/* ==========================================================================
   AUTHENTICATION ROUTES
   ========================================================================== */

/**
 * User Registration
 */
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Missing registration details' });
  }

  try {
    // Check if user exists
    const checkUser = await db.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    if (checkUser.rowCount > 0) {
      return res.status(400).json({ success: false, message: 'Email address already registered' });
    }

    // Encrypt password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const userRole = role || 'agent';

    const insertSql = `
      INSERT INTO users (name, email, password_hash, role)
      VALUES ($1, $2, $3, $4)
    `;
    const params = [name.trim(), email.toLowerCase().trim(), passwordHash, userRole];

    let createdUser;
    if (db.isPostgres) {
      const dbRes = await db.query(insertSql + ' RETURNING id, name, email, role, created_at', params);
      createdUser = dbRes.rows[0];
    } else {
      const dbRes = await db.query(insertSql, params);
      const selectRes = await db.query('SELECT id, name, email, role, created_at FROM users WHERE id = $1', [dbRes.lastID]);
      createdUser = selectRes.rows[0];
    }

    const token = auth.generateToken(createdUser);
    res.status(201).json({
      success: true,
      message: 'User account created successfully',
      token,
      user: createdUser
    });
  } catch (error) {
    console.error('Registration failed:', error);
    res.status(500).json({ success: false, message: 'Server error processing registration' });
  }
});

/**
 * User Login
 */
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password required' });
  }

  try {
    const checkUser = await db.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    if (checkUser.rowCount === 0) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const user = checkUser.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const userSafe = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    const token = auth.generateToken(userSafe);
    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: userSafe
    });
  } catch (error) {
    console.error('Login failed:', error);
    res.status(500).json({ success: false, message: 'Server error processing login' });
  }
});

/**
 * Fetch Current User Details
 */
app.get('/api/auth/me', auth.authenticateToken, async (req, res) => {
  try {
    const userRes = await db.query('SELECT id, name, email, role, created_at FROM users WHERE id = $1', [req.user.id]);
    if (userRes.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'User profile not found' });
    }
    res.status(200).json({ success: true, user: userRes.rows[0] });
  } catch (error) {
    console.error('Me endpoint error:', error);
    res.status(500).json({ success: false, message: 'Server error retrieving identity' });
  }
});

/* ==========================================================================
   COMPLAINTS API ROUTER (Protected behind Auth Token)
   ========================================================================== */

/**
 * Submit and Analyze Complaint Pipeline
 */
app.post('/api/complaints/analyze', auth.authenticateToken, async (req, res) => {
  const { content, source } = req.body;
  if (!content) {
    return res.status(400).json({ success: false, message: 'Complaint text body is required' });
  }

  try {
    const sourceChannel = source || 'text';
    console.log(`🧠 Ingesting complaint from channel: ${sourceChannel}`);

    // Trigger Gemini/LLM Analysis
    const aiAnalysis = await gemini.analyzeComplaint(content, sourceChannel);

    // Save in Database
    const insertSql = `
      INSERT INTO complaints (
        original_text, summary, issue_type, sub_category, root_cause,
        priority, sentiment, responsible_team, next_action, source, status, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `;

    const params = [
      content,
      aiAnalysis.summary,
      aiAnalysis.issueType,
      aiAnalysis.subCategory,
      aiAnalysis.rootCause,
      aiAnalysis.priority,
      aiAnalysis.sentiment,
      aiAnalysis.responsibleTeam,
      aiAnalysis.nextAction,
      sourceChannel,
      'Open'
    ];

    let savedRecord;
    if (db.isPostgres) {
      const dbRes = await db.query(insertSql + ' RETURNING *', params);
      savedRecord = dbRes.rows[0];
    } else {
      const dbRes = await db.query(insertSql, params);
      const selectRes = await db.query('SELECT * FROM complaints WHERE id = $1', [dbRes.lastID]);
      savedRecord = selectRes.rows[0];
    }

    res.status(201).json({
      success: true,
      message: 'Complaint ingested and processed successfully',
      complaint: savedRecord
    });
  } catch (error) {
    console.error('Triage pipeline failed:', error);
    res.status(500).json({ success: false, message: 'Cognitive analysis execution error' });
  }
});

/**
 * Fetch Filterable Complaints Registry List
 */
app.get('/api/complaints', auth.authenticateToken, async (req, res) => {
  const { status, priority, team, search } = req.query;

  let sql = 'SELECT * FROM complaints WHERE 1=1';
  const params = [];
  let paramIdx = 1;

  if (status) {
    sql += ` AND status = $${paramIdx}`;
    params.push(status);
    paramIdx++;
  }
  if (priority) {
    sql += ` AND priority = $${paramIdx}`;
    params.push(priority);
    paramIdx++;
  }
  if (team) {
    sql += ` AND responsible_team = $${paramIdx}`;
    params.push(team);
    paramIdx++;
  }
  if (search) {
    sql += ` AND (original_text LIKE $${paramIdx} OR summary LIKE $${paramIdx} OR issue_type LIKE $${paramIdx} OR sub_category LIKE $${paramIdx})`;
    params.push(`%${search}%`);
    paramIdx++;
  }

  sql += ' ORDER BY created_at DESC';

  try {
    const listRes = await db.query(sql, params);
    res.status(200).json({
      success: true,
      count: listRes.rowCount,
      complaints: listRes.rows
    });
  } catch (error) {
    console.error('Fetch complaints list failed:', error);
    res.status(500).json({ success: false, message: 'Server error retrieving complaints records' });
  }
});

/**
 * Fetch Single Complaint Details (Including Comments / Timeline history)
 */
app.get('/api/complaints/:id', auth.authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    const complaintRes = await db.query('SELECT * FROM complaints WHERE id = $1', [id]);
    if (complaintRes.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Complaint record not found' });
    }

    // Join comments with user details to construct timeline audit log
    const commentsRes = await db.query(
      `SELECT c.*, u.name as author_name, u.role as author_role 
       FROM comments c 
       LEFT JOIN users u ON c.user_id = u.id 
       WHERE c.complaint_id = $1 
       ORDER BY c.created_at ASC`,
      [id]
    );

    res.status(200).json({
      success: true,
      complaint: complaintRes.rows[0],
      comments: commentsRes.rows
    });
  } catch (error) {
    console.error('Fetch complaint details failed:', error);
    res.status(500).json({ success: false, message: 'Server error loading complaint dashboard info' });
  }
});

/**
 * Patch Update Complaint Variables
 */
app.patch('/api/complaints/:id', auth.authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { status, priority, responsible_team, assigned_to_user_id } = req.body;

  let updateFields = [];
  const params = [id];
  let paramIdx = 2;

  if (status !== undefined) {
    updateFields.push(`status = $${paramIdx}`);
    params.push(status);
    paramIdx++;
  }
  if (priority !== undefined) {
    updateFields.push(`priority = $${paramIdx}`);
    params.push(priority);
    paramIdx++;
  }
  if (responsible_team !== undefined) {
    updateFields.push(`responsible_team = $${paramIdx}`);
    params.push(responsible_team);
    paramIdx++;
  }
  if (assigned_to_user_id !== undefined) {
    updateFields.push(`assigned_to_user_id = $${paramIdx}`);
    params.push(assigned_to_user_id);
    paramIdx++;
  }

  if (updateFields.length === 0) {
    return res.status(400).json({ success: false, message: 'No editable fields supplied' });
  }

  updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
  const updateSql = `UPDATE complaints SET ${updateFields.join(', ')} WHERE id = $1`;

  try {
    await db.query(updateSql, params);

    // Audit trailing log automatic note
    const userNote = `System field modified by ${req.user.name}: ${Object.keys(req.body).map(k => `${k} -> ${req.body[k]}`).join(', ')}`;
    const auditSql = `INSERT INTO comments (complaint_id, user_id, comment_text, created_at) VALUES ($1, $2, $3, CURRENT_TIMESTAMP)`;
    await db.query(auditSql, [id, req.user.id, userNote]);

    const updatedRes = await db.query('SELECT * FROM complaints WHERE id = $1', [id]);
    res.status(200).json({
      success: true,
      message: 'Record updated successfully',
      complaint: updatedRes.rows[0]
    });
  } catch (error) {
    console.error('Update complaint state failed:', error);
    res.status(500).json({ success: false, message: 'Database process error updating fields' });
  }
});

/**
 * Post Comment / Action Note to Complaint Timeline
 */
app.post('/api/complaints/:id/comments', auth.authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { comment_text } = req.body;

  if (!comment_text || comment_text.trim() === '') {
    return res.status(400).json({ success: false, message: 'Comment content cannot be blank' });
  }

  try {
    const insertSql = `
      INSERT INTO comments (complaint_id, user_id, comment_text, created_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
    `;
    const params = [id, req.user.id, comment_text.trim()];

    let createdComment;
    if (db.isPostgres) {
      const dbRes = await db.query(insertSql + ' RETURNING *', params);
      createdComment = dbRes.rows[0];
    } else {
      const dbRes = await db.query(insertSql, params);
      const selectRes = await db.query('SELECT * FROM comments WHERE id = $1', [dbRes.lastID]);
      createdComment = selectRes.rows[0];
    }

    createdComment.author_name = req.user.name;
    createdComment.author_role = req.user.role;

    res.status(201).json({
      success: true,
      comment: createdComment
    });
  } catch (error) {
    console.error('Post comment failed:', error);
    res.status(500).json({ success: false, message: 'Error registering comments timeline entry' });
  }
});

/**
 * Fetch Suggestive Action Resolutions checklists and AI auto replies (RAG Simulation)
 */
app.get('/api/complaints/:id/suggest-resolution', auth.authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    const complaintRes = await db.query('SELECT original_text, issue_type FROM complaints WHERE id = $1', [id]);
    if (complaintRes.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Complaint record not found' });
    }

    const { original_text, issue_type } = complaintRes.rows[0];
    const aiResolution = await gemini.suggestResolution(original_text, issue_type);

    res.status(200).json({
      success: true,
      suggestions: aiResolution
    });
  } catch (error) {
    console.error('Suggest resolution workflow failed:', error);
    res.status(500).json({ success: false, message: 'Error generating response suggestion' });
  }
});

/* ==========================================================================
   ANALYTICS & REPORTING
   ========================================================================== */

/**
 * Retrieve Comprehensive Data Metrics & aggregates
 */
app.get('/api/analytics', auth.authenticateToken, async (req, res) => {
  try {
    const queryRes = await db.query('SELECT created_at, issue_type, priority, responsible_team, sentiment, status FROM complaints');
    const rows = queryRes.rows;

    const total = rows.length;
    const open = rows.filter(r => r.status === 'Open').length;
    const inProgress = rows.filter(r => r.status === 'In Progress').length;
    const resolved = rows.filter(r => r.status === 'Resolved').length;
    
    // SLA Resolution rate
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
    
    // Aggregation matrices
    const issueTypes = {};
    const priorities = {};
    const teams = {};
    const sentiments = {};
    const trends = {};

    rows.forEach(r => {
      issueTypes[r.issue_type] = (issueTypes[r.issue_type] || 0) + 1;
      priorities[r.priority] = (priorities[r.priority] || 0) + 1;
      teams[r.responsible_team] = (teams[r.responsible_team] || 0) + 1;
      sentiments[r.sentiment] = (sentiments[r.sentiment] || 0) + 1;

      // Extract day layout date
      const dateKey = new Date(r.created_at).toISOString().split('T')[0];
      trends[dateKey] = (trends[dateKey] || 0) + 1;
    });

    // Formatting analytics object for Charts UI (Recharts friendly layouts)
    const formattedIssueTypes = Object.keys(issueTypes).map(key => ({ name: key, count: issueTypes[key] }));
    const formattedPriorities = Object.keys(priorities).map(key => ({ name: key, count: priorities[key] }));
    const formattedTeams = Object.keys(teams).map(key => ({ name: key, count: teams[key] }));
    const formattedSentiments = Object.keys(sentiments).map(key => ({ name: key, count: sentiments[key] }));
    
    // Sort trends date chronologically and slice past 7 entry periods
    const formattedTrends = Object.keys(trends)
      .sort((a, b) => new Date(a) - new Date(b))
      .map(key => ({ date: key, complaints: trends[key] }))
      .slice(-7);

    res.status(200).json({
      success: true,
      metrics: {
        total,
        open,
        inProgress,
        resolved,
        resolutionRate
      },
      charts: {
        issueTypes: formattedIssueTypes,
        priorities: formattedPriorities,
        teams: formattedTeams,
        sentiments: formattedSentiments,
        trends: formattedTrends
      }
    });
  } catch (error) {
    console.error('Analytics aggregation failed:', error);
    res.status(500).json({ success: false, message: 'Server error compiling system performance data' });
  }
});

/* ==========================================================================
   INITIALIZE AND LISTEN
   ========================================================================== */

async function startServer() {
  // Execute auto migrations
  await db.initializeDatabase();

  app.listen(PORT, () => {
    console.log(`🚀 Express Application Online on Port: ${PORT}`);
  });
}

startServer();
