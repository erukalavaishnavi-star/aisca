require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');

async function seed() {
  console.log('🌱 Starting database seeding...');
  
  // Verify/Initialize tables first
  await db.initializeDatabase();

  try {
    // 1. Clean existing records to avoid duplicates
    console.log('🧹 Clearing old seed data...');
    await db.query('DELETE FROM comments');
    await db.query('DELETE FROM complaints');
    await db.query('DELETE FROM users');

    // Reset sqlite autoincrement sequences
    if (!db.isPostgres) {
      await db.query("DELETE FROM sqlite_sequence WHERE name IN ('users', 'complaints', 'comments')");
    }

    // 2. Create Seed Users
    console.log('👤 Seeding default users...');
    const salt = await bcrypt.genSalt(10);
    const agentPasswordHash = await bcrypt.hash('agent123', salt);
    const managerPasswordHash = await bcrypt.hash('manager123', salt);

    const userSql = `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)`;
    
    // Insert Agent
    await db.query(userSql, ['Jane Doe', 'agent@logistics.com', agentPasswordHash, 'agent']);
    // Insert Manager
    await db.query(userSql, ['Richard Roe', 'manager@logistics.com', managerPasswordHash, 'manager']);
    
    console.log('✅ Seeding users complete.');

    // 3. Create Seed Complaints
    console.log('📦 Seeding historical complaints database...');

    // Fetch Jane's ID to assign a ticket
    const agentRes = await db.query("SELECT id FROM users WHERE email = 'agent@logistics.com'");
    const agentId = agentRes.rows[0].id;

    const complaints = [
      {
        original_text: "My shipment #L-98481 was supposed to arrive in Dallas three days ago. Nobody from customer support has responded. The medical goods are urgently required for my clinic, and I am losing patient appointments every day because of this unacceptable delay.",
        summary: "Customer reports shipment L-98481 delayed by 3 days, impacting clinic operations.",
        issue_type: "Delivery Delay",
        sub_category: "Late Shipment",
        root_cause: "Highways closed due to severe weather in Oklahoma transit corridor",
        priority: "Critical",
        sentiment: "Frustrated",
        responsible_team: "Operations",
        next_action: "Initiate cargo re-routing scanner checks and update receiver ETA window.",
        source: "email",
        status: "Open",
        assigned_to_user_id: null,
        days_ago: 5
      },
      {
        original_text: "We received the shipment of fragile electronics boxes (Batch #441) at our warehouse this morning. Two full pallets are completely waterlogged and crushed. The outer cardboard wrapping is ripped. We cannot sell these units and require an immediate replacement dispatch.",
        summary: "Fragile electronics boxes received waterlogged and physically crushed.",
        issue_type: "Damaged Goods",
        sub_category: "Water Damage & Crushing",
        root_cause: "Inadequate weather-proofing on freight carrier tarps during storms",
        priority: "High",
        sentiment: "Angry",
        responsible_team: "Fleet Management",
        next_action: "Initiate freight liability review and contact terminal supervisor.",
        source: "text",
        status: "In Progress",
        assigned_to_user_id: agentId,
        days_ago: 3
      },
      {
        original_text: "I am writing because the tracking system has not updated for five days on my order #TRK-8821. It just says 'Departed Sort Facility'. I called support twice and got hung up on. Is my container lost? This has our entire autumn clothing launch items.",
        summary: "Customer reports tracking inactivity for 5 days on clothing cargo TRK-8821.",
        issue_type: "Tracking Issue",
        sub_category: "API Gateway Static Status",
        root_cause: "GPS tracker battery failure on chassis container #8821",
        priority: "Medium",
        sentiment: "Disappointed",
        responsible_team: "Customer Support",
        next_action: "Reset cellular telemetry tracking beacon manually via driver hotline.",
        source: "WhatsApp",
        status: "Open",
        assigned_to_user_id: null,
        days_ago: 2
      },
      {
        original_text: "Your invoice #INV-44109 charges us twice for the fuel surcharge adjustment on load #200. The contract rate is $150, but we were billed $300. Please fix this immediately, we are holding up all logistics payments until this is resolved.",
        summary: "Customer disputes double charging of fuel surcharge on invoice INV-44109.",
        issue_type: "Billing Issue",
        sub_category: "Rate Overcharge Dispute",
        root_cause: "Invoice template calculation error on bulk contracts",
        priority: "Low",
        sentiment: "Neutral",
        responsible_team: "Finance",
        next_action: "Issue credit note matching contracted fuel adjustment schedule.",
        source: "email",
        status: "Resolved",
        assigned_to_user_id: agentId,
        days_ago: 1
      },
      {
        original_text: "The delivery courier who dropped off package #PKG-511 was extremely unprofessional. He refused to bring the pallet to our loading dock, blocked our driveway with his truck for 40 minutes, and yelled at our warehouse receiver when asked to move it. This behavior is unacceptable.",
        summary: "Customer complains about unprofessional conduct and driveway blockage by driver.",
        issue_type: "Driver Behaviour",
        sub_category: "Courier Professional Conduct",
        root_cause: "Driver scheduling pressure leading to service protocol failure",
        priority: "Medium",
        sentiment: "Angry",
        responsible_team: "Fleet Management",
        next_action: "Forward incident review report to regional operations dispatch supervisor.",
        source: "WhatsApp",
        status: "Open",
        assigned_to_user_id: null,
        days_ago: 0
      }
    ];

    const complaintSql = `
      INSERT INTO complaints (
        original_text, summary, issue_type, sub_category, root_cause,
        priority, sentiment, responsible_team, next_action, source, status, assigned_to_user_id, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $13)
    `;

    for (const c of complaints) {
      // Calculate historical date spread
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() - c.days_ago);
      const dateStr = targetDate.toISOString();

      await db.query(complaintSql, [
        c.original_text,
        c.summary,
        c.issue_type,
        c.sub_category,
        c.root_cause,
        c.priority,
        c.sentiment,
        c.responsible_team,
        c.next_action,
        c.source,
        c.status,
        c.assigned_to_user_id,
        dateStr
      ]);
    }

    console.log('✅ Seeding historical complaints database complete.');
    console.log('🚀 Seeding process completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database seeding failed:', error);
    process.exit(1);
  }
}

seed();
