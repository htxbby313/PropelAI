const express = require('express');
const router = express.Router();
const CloseService = require('./services/closeService');
const SyncService = require('./services/syncService');
const AppFolioSyncService = require('./services/appfolioSyncService');
const EmailService = require('./services/emailService');
const { triageMaintenanceRequest } = require('./services/triageService');
const {
  authMiddleware,
  createSession,
  destroySession,
  hashPassword,
  normalizeEmail,
  requireRole,
  validatePassword,
  verifyPassword,
} = require('./auth');

function setupRoutes(db) {
  const syncService = new SyncService(db);
  const appFolioSyncService = new AppFolioSyncService(db);
  const emailService = new EmailService(db);

  // --- Auth & Onboarding ---
  router.post('/auth/signup', async (req, res) => {
    let transactionStarted = false;
    try {
      const { company_name, password, name } = req.body;
      const email = normalizeEmail(req.body.email);
      const allowedAgentTypes = new Set(['maintenance', 'leasing', 'general']);
      const agentType = allowedAgentTypes.has(req.body.agent_type) ? req.body.agent_type : 'general';

      if (!company_name || company_name.trim().length < 2) {
        return res.status(400).json({ error: 'Company name must be at least 2 characters.' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'A valid email address is required.' });
      }
      if (!validatePassword(password)) {
        return res.status(400).json({
          error: 'Password must be at least 12 characters and include uppercase, lowercase, and a number.'
        });
      }

      await db.exec('BEGIN IMMEDIATE');
      transactionStarted = true;

      // 1. Create Company
      const companyResult = await db.run(
        'INSERT INTO companies (name, email) VALUES (?, ?)',
        [company_name.trim(), email]
      );
      const companyId = companyResult.lastID;

      // 2. Create the owner account and provision the first agent
      const adminEmails = String(process.env.ADMIN_EMAILS || '')
        .split(',')
        .map(normalizeEmail)
        .filter(Boolean);
      const role = adminEmails.includes(email) ? 'admin' : 'owner';
      const userResult = await db.run(
        `INSERT INTO users (company_id, email, name, password_hash, role)
         VALUES (?, ?, ?, ?, ?)`,
        [companyId, email, String(name || '').trim() || null, hashPassword(password), role]
      );

      const agentName = `${company_name.trim()} AI`;
      const agentResult = await db.run(
        'INSERT INTO agents (company_id, name, type, config) VALUES (?, ?, ?, ?)',
        [companyId, agentName, agentType, JSON.stringify({ tone: 'professional', welcome_message: 'Hello, how can I help you today?' })]
      );
      const agentId = agentResult.lastID;

      // 3. Populate Onboarding Tasks
      const onboardingTasks = [
        { type: 'onboarding', payload: { message: 'Welcome to Prop Pulse! Your first agent is ready.' } },
        { type: 'onboarding', payload: { message: 'Upload your tenant handbook to the knowledge base.' } },
        { type: 'onboarding', payload: { message: 'Connect your CRM to sync leads and appointments.' } }
      ];

      for (const task of onboardingTasks) {
        await db.run(
          'INSERT INTO tasks (company_id, agent_id, type, payload, status) VALUES (?, ?, ?, ?, ?)',
          [companyId, agentId, task.type, JSON.stringify(task.payload), 'pending']
        );
      }

      await db.exec('COMMIT');
      transactionStarted = false;
      await createSession(db, userResult.lastID, req, res);

      res.json({
        success: true,
        agent_id: agentId,
        user: { id: userResult.lastID, email, name: name || null, role, company_id: companyId },
        message: 'Signup successful. Onboarding tasks created.'
      });
    } catch (err) {
      if (transactionStarted) await db.exec('ROLLBACK').catch(() => {});
      if (err.message.includes('UNIQUE constraint failed')) {
        res.status(409).json({ error: 'Email already registered.' });
      } else {
        console.error('Signup failed:', err);
        res.status(500).json({ error: 'Unable to create the account.' });
      }
    }
  });

  router.post('/auth/login', async (req, res) => {
    const email = normalizeEmail(req.body.email);
    const user = await db.get(
      `SELECT users.*, companies.name AS company_name
       FROM users JOIN companies ON companies.id = users.company_id
       WHERE users.email = ? AND users.status = 'active'`,
      [email]
    );
    if (!user || !verifyPassword(req.body.password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    await createSession(db, user.id, req, res);
    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        company_id: user.company_id,
        company_name: user.company_name,
      }
    });
  });

  const requireAuth = authMiddleware(db);
  router.get('/auth/me', requireAuth, (req, res) => res.json({ user: req.auth }));
  router.post('/auth/logout', requireAuth, async (req, res) => {
    await destroySession(db, req, res);
    res.json({ success: true });
  });

  router.use((req, res, next) => {
    if (req.path.startsWith('/public/') || req.path === '/leads/demo') return next();
    return requireAuth(req, res, next);
  });

  router.use((req, res, next) => {
    if (req.path.startsWith('/admin/')) return requireRole('admin')(req, res, next);
    return next();
  });

  router.use((req, res, next) => {
    if (req.path.startsWith('/public/') && process.env.PUBLIC_PORTALS_ENABLED !== 'true') {
      return res.status(503).json({
        error: 'Public portals are disabled until unguessable access tokens are configured.'
      });
    }
    const isWrite = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    const integrationWrite = isWrite
      && (req.path.startsWith('/appfolio') || req.path.startsWith('/integrations'));
    const outboundWrite = isWrite
      && (req.path === '/emails/send' || req.path.startsWith('/outbound/'));

    if (integrationWrite && process.env.EXTERNAL_INTEGRATIONS_ENABLED !== 'true') {
      return res.status(503).json({
        error: 'Demo mode: external integrations are disabled until production verification is complete.'
      });
    }
    if (outboundWrite && process.env.OUTBOUND_EMAIL_ENABLED !== 'true') {
      return res.status(503).json({
        error: 'Demo mode: outbound email is disabled until approval and suppression safeguards are configured.'
      });
    }
    next();
  });

  router.use((req, res, next) => {
    if (!req.auth) return next();
    const requestedBodyCompany = req.body?.company_id;
    const requestedQueryCompany = req.query?.company_id;
    const bodyCompanyId = req.auth.role === 'admin' && requestedBodyCompany
      ? requestedBodyCompany
      : req.auth.companyId;
    const queryCompanyId = req.auth.role === 'admin' && requestedQueryCompany
      ? requestedQueryCompany
      : req.auth.companyId;
    req.body = { ...req.body, company_id: bodyCompanyId };
    Object.defineProperty(req, 'query', {
      configurable: true,
      value: { ...req.query, company_id: String(queryCompanyId) },
    });
    next();
  });

  router.get('/companies/:id', async (req, res) => {
    try {
      const companyId = req.auth.role === 'admin' ? req.params.id : req.auth.companyId;
      const company = await db.get(
        'SELECT id, name, email, status, created_at FROM companies WHERE id = ?',
        [companyId]
      );
      if (company) {
        res.json(company);
      } else {
        res.status(404).json({ error: 'Company not found' });
      }
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Public route for tenant portal links
  router.get('/public/pilots/:pilotId', async (req, res) => {
    try {
      const pilot = await db.get(
        `SELECT pilots.*, companies.name as company_name, companies.email as company_email
         FROM pilots
         JOIN companies ON companies.id = pilots.company_id
         WHERE pilots.id = ?`,
        [req.params.pilotId]
      );

      if (!pilot) {
        return res.status(404).json({ error: 'Pilot not found' });
      }

      const properties = await db.all(
        'SELECT id, name, address, units FROM properties WHERE company_id = ? ORDER BY id ASC',
        [pilot.company_id]
      );

      const primaryProperty = properties[0] || null;

      res.json({
        pilot: {
          id: pilot.id,
          company_id: pilot.company_id,
          start_date: pilot.start_date,
          end_date: pilot.end_date,
          status: pilot.status,
          conversion_status: pilot.conversion_status,
        },
        company: {
          id: pilot.company_id,
          name: pilot.company_name,
          email: pilot.company_email,
        },
        primary_property: primaryProperty,
        properties,
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/leads/demo', async (req, res) => {
    try {
      const { company_name, contact_name, email, notes } = req.body;
      await db.run(
        'INSERT INTO leads (company_name, contact_name, email, notes, status) VALUES (?, ?, ?, ?, ?)',
        [company_name, contact_name, email, notes, 'demo_requested']
      );
      res.json({ success: true, message: 'Demo request received.' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Helper: Get Agent ID by Type
  async function getAgentId(type, companyId = 1) {
    const agent = await db.get('SELECT id FROM agents WHERE type = ? AND (company_id = ? OR company_id IS NULL) LIMIT 1', [type, companyId]);
    return agent ? agent.id : 1;
  }

  // Helper: Log AI Task
  async function logAITask(agentType, type, payload, companyId = 1) {
    const agentId = await getAgentId(agentType, companyId);
    await db.run(
      'INSERT INTO tasks (company_id, agent_id, type, payload, status) VALUES (?, ?, ?, ?, ?)',
      [companyId, agentId, type, JSON.stringify(payload), 'completed']
    );
  }

  // Helper: Trigger Sync and Webhooks (stubs)
  async function triggerSync(type, data, companyId = 1) {
    // 1. Existing Simulated CRM sync
    if (type === 'lead') {
      await db.run(
        'INSERT INTO crm_leads (company_id, external_id, name, email, source) VALUES (?, ?, ?, ?, ?)',
        [companyId, Math.random().toString(36).substring(7), data.contact_name, data.email, 'Prop Pulse Sync']
      );
      
      // Real Close Sync
      const lead = await db.get('SELECT id FROM leads WHERE email = ? AND company_id = ?', [data.email, companyId]);
      if (lead) await syncService.syncLead(lead.id, companyId);

    } else if (type === 'appointment') {
      const prop = await db.get(
        'SELECT name FROM properties WHERE id = ? AND company_id = ?',
        [data.property_id, companyId]
      );
      await db.run(
        'INSERT INTO crm_appointments (company_id, external_id, property_name, prospect_name, appointment_time) VALUES (?, ?, ?, ?, ?)',
        [companyId, Math.random().toString(36).substring(7), prop?.name || 'Unknown', data.prospect_name, data.time]
      );

      // Real Close Sync
      const app = await db.get('SELECT id FROM appointments WHERE email = ? AND time = ? AND company_id = ?', [data.email, data.time, companyId]);
      if (app) await syncService.syncAppointment(app.id, companyId);
    }
    
    await db.run('UPDATE integrations SET last_sync = CURRENT_TIMESTAMP WHERE name = ? AND (company_id = ? OR company_id IS NULL)', ['Simulated CRM', companyId]);
  }

  async function triggerWebhooks(event, payload, companyId = 1) {
    const hooks = await db.all('SELECT url FROM webhooks WHERE (event_type = ? OR event_type = ?) AND (company_id = ? OR company_id IS NULL)', [event, 'all', companyId]);
    for (const hook of hooks) {
      console.log(`Triggering webhook to ${hook.url} for event ${event} (Company: ${companyId})`);
    }
  }

  // Business Logic: Maintenance Triage
  async function performMaintenanceTriage(property_id, tenant_name, issue, companyId = 1) {
    const prop = await db.get(
      'SELECT * FROM properties WHERE id = ? AND company_id = ?',
      [property_id, companyId]
    );
    if (!prop) throw new Error('Property not found in this company.');
    const triageResult = triageMaintenanceRequest({
      issue,
      units: prop?.units || 2,
      outside_temp: 90 // Default to Houston summer for simulation, could be fetched via API later
    });

    const { priority, category, escalation, instructions } = triageResult;

    const result = await db.run(
      'INSERT INTO maintenance_requests (company_id, property_id, tenant_name, issue, priority) VALUES (?, ?, ?, ?, ?)',
      [companyId, property_id, tenant_name, issue, priority]
    );

    const payload = { property_id, tenant_name, issue, priority, category, escalation, instructions };
    await logAITask('maintenance', 'maintenance_triage', payload, companyId);
    await triggerWebhooks('maintenance_triage', payload, companyId);

    // Mock notification
    await sendSimulatedEmail(companyId, 'manager@propel.ai', `Maintenance Alert: ${category}`, `Tenant ${tenant_name} reported: ${issue}. Action: ${escalation}`);

    // Phase 2: Auto-create AppFolio Work Order for high-priority triage when connected
    let workOrderResult = null;
    if (priority === 'high') {
      try {
        const afSettings = await db.get(
          'SELECT status FROM appfolio_settings WHERE company_id = ?',
          [companyId]
        );
        if (afSettings && afSettings.status === 'connected') {
          workOrderResult = await appFolioSyncService.createWorkOrder(
            companyId, result.lastID, triageResult
          );
          console.log(`AppFolio Work Order created for high-priority request ${result.lastID}:`, workOrderResult);
        } else {
          console.log(`AppFolio not connected for company ${companyId}. Skipping work order creation.`);
        }
      } catch (woError) {
        // Don't fail the triage if work order creation fails — log and continue
        console.error(`Failed to create AppFolio work order for request ${result.lastID}:`, woError.message);
      }
    }

    return { 
      id: result.lastID, 
      priority, category, escalation, instructions, 
      status: 'open',
      work_order: workOrderResult 
    };
  }

  // Business Logic: Scheduling
  async function performScheduling(property_id, prospect_name, email, time, companyId = 1) {
    const requestedTime = new Date(time);
    const existingApps = await db.all('SELECT time FROM appointments WHERE property_id = ?', [property_id]);
    
    const isConflict = existingApps.some(app => {
      const appTime = new Date(app.time);
      const diff = Math.abs(requestedTime - appTime) / (1000 * 60);
      return diff < 30;
    });

    if (isConflict) {
      throw new Error('Conflict: Appointment already scheduled near this time.');
    }

    const result = await db.run(
      'INSERT INTO appointments (company_id, property_id, prospect_name, email, time) VALUES (?, ?, ?, ?, ?)',
      [companyId, property_id, prospect_name, email, time]
    );
    
    const payload = { property_id, prospect_name, email, time };
    await logAITask('scheduling', 'viewing_scheduled', payload, companyId);
    await triggerSync('appointment', payload, companyId);
    await triggerWebhooks('viewing_scheduled', payload, companyId);

    // Mock notification
    await sendSimulatedEmail(companyId, 'prospect@example.com', 'Viewing Scheduled', `Your viewing for property ${property_id} is scheduled at ${time}.`);

    return { id: result.lastID, success: true };
  }

  // Business Logic: Inquiry
  async function performInquiry(type, contact_name, contact_info, message, companyId = 1) {
    await db.run(
      'INSERT INTO leads (company_id, contact_name, email, notes, status) VALUES (?, ?, ?, ?, ?)',
      [companyId, contact_name, contact_info, `Inquiry via ${type}: ${message}`, 'new']
    );

    const payload = { type, contact_name, message };
    await logAITask('general', 'inquiry_processed', payload, companyId);
    await triggerSync('lead', { contact_name, email: contact_info }, companyId);
    await triggerWebhooks('inquiry_processed', payload, companyId);

    // Mock notification
    await sendSimulatedEmail(companyId, contact_info, 'Inquiry Received', `Thank you for your inquiry, ${contact_name}. Our AI agent is processing your request.`);

    return { success: true };
  }

  // Agents Routes
  router.get('/agents', async (req, res) => {
    const companyId = req.query.company_id || 1;
    const agents = await db.all('SELECT * FROM agents WHERE company_id = ? OR company_id IS NULL', [companyId]);
    res.json(agents);
  });

  router.post('/agents', async (req, res) => {
    const { name, type, config, company_id } = req.body;
    const companyId = company_id || 1;
    const result = await db.run(
      'INSERT INTO agents (company_id, name, type, config) VALUES (?, ?, ?, ?)',
      [companyId, name, type, JSON.stringify(config)]
    );
    res.json({ id: result.lastID, name, type, config });
  });

  // Properties Routes
  router.get('/properties', async (req, res) => {
    const companyId = req.query.company_id || 1;
    const properties = await db.all('SELECT * FROM properties WHERE company_id = ? OR company_id IS NULL', [companyId]);
    res.json(properties);
  });

  router.post('/properties', async (req, res) => {
    const { name, address, description, units, company_id } = req.body;
    const companyId = company_id || 1;
    const result = await db.run(
      'INSERT INTO properties (company_id, name, address, description, units) VALUES (?, ?, ?, ?, ?)',
      [companyId, name, address, description, units]
    );
    res.json({ id: result.lastID, name, address, description, units });
  });

  // Knowledge Base Routes
  router.post('/knowledge', async (req, res) => {
    const { agent_id, content, company_id } = req.body;
    const companyId = company_id || 1;
    await db.run('INSERT INTO knowledge_base (company_id, agent_id, content) VALUES (?, ?, ?)', [companyId, agent_id, content]);
    res.json({ success: true });
  });

  router.get('/knowledge/query', async (req, res) => {
    const { q, company_id } = req.query;
    const companyId = company_id || 1;
    const allKb = await db.all('SELECT content FROM knowledge_base WHERE company_id = ? OR company_id IS NULL', [companyId]);
    const queryWords = q.toLowerCase().split(' ');
    const results = allKb.filter(kb => 
      queryWords.some(word => kb.content.toLowerCase().includes(word))
    ).map(kb => kb.content);

    await logAITask('general', 'kb_query', { query: q, results_count: results.length }, companyId);
    res.json({ query: q, results });
  });

  // Maintenance Routes
  router.get('/maintenance', async (req, res) => {
    const companyId = req.query.company_id || 1;
    const requests = await db.all('SELECT maintenance_requests.*, properties.name as property_name FROM maintenance_requests JOIN properties ON properties.id = property_id WHERE maintenance_requests.company_id = ? OR maintenance_requests.company_id IS NULL', [companyId]);
    res.json(requests);
  });

  router.post('/maintenance/triage', async (req, res) => {
    try {
      const { property_id, tenant_name, issue, company_id } = req.body;
      const companyId = company_id || 1;
      const result = await performMaintenanceTriage(property_id, tenant_name, issue, companyId);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Appointments Routes
  router.get('/appointments', async (req, res) => {
    const companyId = req.query.company_id || 1;
    const apps = await db.all('SELECT appointments.*, properties.name as property_name FROM appointments JOIN properties ON properties.id = property_id WHERE appointments.company_id = ? OR appointments.company_id IS NULL ORDER BY time ASC', [companyId]);
    res.json(apps);
  });

  router.post('/appointments/book', async (req, res) => {
    try {
      const { property_id, prospect_name, email, time, company_id } = req.body;
      const companyId = company_id || 1;
      const result = await performScheduling(property_id, prospect_name, email, time, companyId);
      res.json(result);
    } catch (err) {
      if (err.message.includes('Conflict')) {
        res.status(409).json({ error: err.message });
      } else {
        res.status(500).json({ error: err.message });
      }
    }
  });

  // Inquiry Routes
  router.post('/inquiries', async (req, res) => {
    try {
      const { type, contact_name, contact_info, message, company_id } = req.body;
      const companyId = company_id || 1;
      const result = await performInquiry(type, contact_name, contact_info, message, companyId);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Voice AI Simulation
  router.post('/voice/process', async (req, res) => {
    try {
      const { transcript, company_id, simulate_latency } = req.body;
      const companyId = company_id || 1;
      
      if (simulate_latency) {
        await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate AI "thinking"
      }

      let decision = { type: 'general_inquiry', data: {}, confidence: 0.95 };
      const lowerTranscript = transcript.toLowerCase();
      const maintenanceKeywords = ['leak', 'flood', 'fire', 'burst', 'broken', 'fix', 'repair', 'emergency', 'water', 'drain'];
      const schedulingKeywords = ['viewing', 'tour', 'schedule', 'appointment', 'visit', 'see the place'];

      if (maintenanceKeywords.some(kw => lowerTranscript.includes(kw))) {
        const props = await db.all('SELECT id FROM properties WHERE company_id = ? OR company_id IS NULL', [companyId]);
        const propId = props[0]?.id || 1; 
        const triageResult = await performMaintenanceTriage(propId, 'Voice Caller', transcript, companyId);
        decision = { 
          type: 'maintenance_request', 
          data: triageResult,
          ai_reasoning: `Detected maintenance keywords. Triage identified ${triageResult.priority} priority issue.`
        };
      } else if (schedulingKeywords.some(kw => lowerTranscript.includes(kw))) {
        decision = { 
          type: 'scheduling_request', 
          data: { prospect_name: 'Voice Caller', instruction: 'Please call back to confirm time' },
          ai_reasoning: 'Tenant requested a viewing/tour. Routing to scheduling agent.'
        };
        await logAITask('scheduling', 'voice_scheduling_inquiry', { transcript }, companyId);
      } else {
        await logAITask('general', 'voice_general_inquiry', { transcript }, companyId);
        decision.ai_reasoning = 'No urgent keywords detected. Logged as general inquiry.';
      }

      await triggerWebhooks('voice_call_processed', { transcript, decision }, companyId);
      res.json({ decision, transcript_received: transcript });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Simulation Engine
  router.post('/simulation/trigger', async (req, res) => {
    const { company_id } = req.body;
    const companyId = company_id || 1;
    const props = await db.all('SELECT id FROM properties WHERE company_id = ? OR company_id IS NULL', [companyId]);
    if (props.length === 0) return res.status(400).json({ error: 'No properties found for this company.' });
    
    const scenarios = [
      {
        name: 'Burst Pipe',
        action: async () => {
          const propId = props[Math.floor(Math.random() * props.length)].id;
          return await performMaintenanceTriage(propId, 'Simulation Bot', 'URGENT: Water is flooding from the ceiling!', companyId);
        }
      },
      {
        name: 'New Viewing Request',
        action: async () => {
          return await performInquiry('simulation', 'Prospective Tenant', 'bot@sim.com', 'I would like to see the 2-bedroom unit.', companyId);
        }
      }
    ];

    const scenario = scenarios[Math.floor(Math.random() * scenarios.length)];
    const result = await scenario.action();
    res.json({ scenario: scenario.name, result, status: 'triggered' });
  });

  router.get('/simulation/run-tests', async (req, res) => {
    const scenarios = require('./scenarios');
    const results = scenarios.map(s => ({
      name: s.name,
      result: triageMaintenanceRequest(s)
    }));
    res.json({
      total: scenarios.length,
      passed: results.filter(r => r.result.priority === scenarios.find(s => s.name === r.name).expected_priority).length,
      results
    });
  });

  // Documents Routes
  router.get('/documents', async (req, res) => {
    const companyId = req.query.company_id || 1;
    const docs = await db.all('SELECT * FROM documents WHERE company_id = ? OR company_id IS NULL ORDER BY created_at DESC', [companyId]);
    res.json(docs);
  });

  router.post('/documents', async (req, res) => {
    const { name, type, company_id } = req.body;
    const companyId = company_id || 1;
    const result = await db.run(
      'INSERT INTO documents (company_id, name, type, status) VALUES (?, ?, ?, ?)',
      [companyId, name, type, 'processing']
    );
    const docId = result.lastID;

    setTimeout(async () => {
      const summary = `AI Review of ${name}: No issues found. Standard ${type} clauses present.`;
      await db.run('UPDATE documents SET status = ?, summary = ? WHERE id = ?', ['completed', summary, docId]);
      await logAITask('general', 'document_processed', { name, summary }, companyId);
      await triggerWebhooks('document_processed', { name, summary }, companyId);
    }, 5000);

    res.json({ id: docId, name, status: 'processing' });
  });

  // Leads Routes
  router.get('/leads', async (req, res) => {
    const companyId = req.query.company_id || 1;
    const leads = await db.all('SELECT * FROM leads WHERE company_id = ? OR company_id IS NULL ORDER BY created_at DESC', [companyId]);
    res.json(leads);
  });

  router.post('/leads', async (req, res) => {
    try {
      const { company_id, company_name, contact_name, email, notes, status } = req.body;
      const companyId = company_id || 1;
      const result = await db.run(
        'INSERT INTO leads (company_id, company_name, contact_name, email, notes, status) VALUES (?, ?, ?, ?, ?, ?)',
        [companyId, company_name, contact_name, email, notes, status || 'new']
      );
      res.json({ id: result.lastID, success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.patch('/leads/:id', async (req, res) => {
    const { status } = req.body;
    const companyId = req.auth.companyId;
    await db.run(
      'UPDATE leads SET status = ? WHERE id = ? AND company_id = ?',
      [status, req.params.id, companyId]
    );
    res.json({ success: true });
  });

  // Billing Routes
  router.get('/billing', async (req, res) => {
    const companyId = req.query.company_id || 1;
    const bills = await db.all('SELECT * FROM billing WHERE company_id = ? OR company_id IS NULL ORDER BY created_at DESC', [companyId]);
    res.json(bills);
  });

  router.post('/billing/invoice', async (req, res) => {
    const { customer_id, amount, plan, company_id } = req.body;
    const companyId = company_id || 1;
    await db.run(
      'INSERT INTO billing (company_id, customer_id, amount, plan, status) VALUES (?, ?, ?, ?, ?)',
      [companyId, customer_id, amount, plan, 'paid']
    );
    res.json({ success: true });
  });

  // --- Emails ---
  router.get('/emails/outbox', async (req, res) => {
    const companyId = req.query.company_id || 1;
    const emails = await db.all('SELECT * FROM outbox WHERE company_id = ? OR company_id IS NULL ORDER BY created_at DESC', [companyId]);
    res.json(emails);
  });

  router.post('/emails/send', async (req, res) => {
    try {
      const { company_id, recipient, subject, body } = req.body;
      const companyId = company_id || 1;
      
      const result = await db.run(
        'INSERT INTO outbox (company_id, recipient, subject, body, status) VALUES (?, ?, ?, ?, ?)',
        [companyId, recipient, subject, body, 'pending']
      );
      const emailId = result.lastID;

      // Simulate sending delay
      setTimeout(async () => {
        await db.run(
          'UPDATE outbox SET status = ?, sent_at = CURRENT_TIMESTAMP WHERE id = ?',
          ['sent', emailId]
        );
        console.log(`Simulated email sent to ${recipient}: ${subject}`);
      }, 1000);

      res.json({ success: true, id: emailId, status: 'pending' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  async function sendSimulatedEmail(companyId, recipient, subject, body) {
    const result = await db.run(
      'INSERT INTO outbox (company_id, recipient, subject, body, status) VALUES (?, ?, ?, ?, ?)',
      [companyId, recipient, subject, body, 'pending']
    );
    const emailId = result.lastID;
    setTimeout(async () => {
      await db.run(
        'UPDATE outbox SET status = ?, sent_at = CURRENT_TIMESTAMP WHERE id = ?',
        ['sent', emailId]
      );
    }, 1000);
  }

  // CRM Simulation Routes
  router.get('/crm/leads', async (req, res) => {
    const companyId = req.query.company_id || 1;
    const leads = await db.all('SELECT * FROM crm_leads WHERE company_id = ? OR company_id IS NULL ORDER BY created_at DESC', [companyId]);
    res.json(leads);
  });

  router.get('/crm/appointments', async (req, res) => {
    const companyId = req.query.company_id || 1;
    const apps = await db.all('SELECT * FROM crm_appointments WHERE company_id = ? OR company_id IS NULL ORDER BY created_at DESC', [companyId]);
    res.json(apps);
  });

  // Integrations Routes
  router.get('/integrations', async (req, res) => {
    const companyId = req.query.company_id || 1;
    const integrations = await db.all('SELECT * FROM integrations WHERE company_id = ? OR company_id IS NULL', [companyId]);
    res.json(integrations);
  });

  router.patch('/integrations/:id', async (req, res) => {
    try {
      const { status, api_key, config } = req.body;
      const sets = [];
      const params = [];
      if (status) { sets.push('status = ?'); params.push(status); }
      if (api_key) { sets.push('api_key = ?'); params.push(api_key); }
      if (config) { sets.push('config = ?'); params.push(typeof config === 'string' ? config : JSON.stringify(config)); }
      
      if (sets.length > 0) {
        params.push(req.params.id);
        params.push(req.auth.companyId);
        await db.run(
          `UPDATE integrations SET ${sets.join(', ')} WHERE id = ? AND company_id = ?`,
          params
        );
      }
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.get('/integrations/webhooks', async (req, res) => {
    const companyId = req.query.company_id || 1;
    const hooks = await db.all('SELECT * FROM webhooks WHERE company_id = ? OR company_id IS NULL', [companyId]);
    res.json(hooks);
  });

  router.post('/integrations/webhooks', async (req, res) => {
    const { url, event_type, company_id } = req.body;
    const companyId = company_id || 1;
    await db.run('INSERT INTO webhooks (company_id, url, event_type) VALUES (?, ?, ?)', [companyId, url, event_type]);
    res.json({ success: true });
  });

  // Tasks Route
  router.get('/tasks', async (req, res) => {
    const companyId = req.query.company_id || 1;
    const tasks = await db.all('SELECT tasks.*, agents.name as agent_name FROM tasks JOIN agents ON agents.id = agent_id WHERE tasks.company_id = ? OR tasks.company_id IS NULL ORDER BY created_at DESC LIMIT 50', [companyId]);
    res.json(tasks);
  });

  // Stats Route for KPI Dashboard
  router.get('/stats', async (req, res) => {
    try {
      const companyId = req.query.company_id || 1;
      
      // 1. MRR (Simplified: Sum of paid invoices)
      const mrrResult = await db.get('SELECT SUM(amount) as mrr FROM billing WHERE company_id = ? AND status = "paid"', [companyId]);
      const mrr = mrrResult?.mrr || 0;

      // 2. Lead Conversion Rate
      const totalLeads = await db.get('SELECT COUNT(*) as count FROM leads WHERE company_id = ?', [companyId]);
      const qualifiedLeads = await db.get('SELECT COUNT(*) as count FROM leads WHERE company_id = ? AND status IN ("qualified", "demo_scheduled", "closed")', [companyId]);
      const conversionRate = totalLeads.count > 0 ? (qualifiedLeads.count / totalLeads.count) * 100 : 0;

      // 3. Agent Task Volume (Last 30 days)
      const taskVolume = await db.get('SELECT COUNT(*) as count FROM tasks WHERE company_id = ? AND created_at >= date("now", "-30 days")', [companyId]);

      // 4. Activity Breakdown (Tasks by type)
      const activityBreakdown = await db.all('SELECT type, COUNT(*) as count FROM tasks WHERE company_id = ? GROUP BY type', [companyId]);

      res.json({
        mrr,
        conversion_rate: conversionRate.toFixed(1),
        task_volume: taskVolume.count,
        activity_breakdown: activityBreakdown
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- Admin & Pilot Management ---
  router.get('/admin/pilots', async (req, res) => {
    try {
      const pilots = await db.all(`
        SELECT pilots.*, companies.name as company_name 
        FROM pilots 
        JOIN companies ON companies.id = pilots.company_id
        ORDER BY pilots.created_at DESC
      `);
      res.json(pilots);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/admin/pilots', async (req, res) => {
    try {
      const { company_id, start_date, end_date, setup_fee } = req.body;
      const result = await db.run(
        'INSERT INTO pilots (company_id, start_date, end_date, setup_fee, status) VALUES (?, ?, ?, ?, ?)',
        [company_id, start_date, end_date, setup_fee || 1500.0, 'pending']
      );
      const pilotId = result.lastID;

      // Default Checklist aligned with pilot_offer_document.md
      const steps = [
        'Initial Demo & Discovery Call',
        'Property & Unit Data Import',
        'Maintenance Vendor List & SMS Config',
        'CRM Integration (Yardi/AppFolio/Other)',
        'Emergency Escalation Protocols Defined',
        'AI Intake Configuration (Phone/Email)',
        'Setup Fee Paid ($1,500)',
        'Day 1 Launch (Go-Live)'
      ];

      for (const step of steps) {
        await db.run('INSERT INTO pilot_checklist (pilot_id, step_name) VALUES (?, ?)', [pilotId, step]);
      }

      res.json({ id: pilotId, success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.patch('/admin/pilots/:id', async (req, res) => {
    try {
      const { status, start_date, end_date, conversion_status } = req.body;
      const sets = [];
      const params = [];
      if (status) { sets.push('status = ?'); params.push(status); }
      if (start_date) { sets.push('start_date = ?'); params.push(start_date); }
      if (end_date) { sets.push('end_date = ?'); params.push(end_date); }
      if (conversion_status) { sets.push('conversion_status = ?'); params.push(conversion_status); }
      
      if (sets.length > 0) {
        params.push(req.params.id);
        await db.run(`UPDATE pilots SET ${sets.join(', ')} WHERE id = ?`, params);
      }

      // If status is active, ensure company is active
      if (status === 'active') {
        const pilot = await db.get('SELECT company_id FROM pilots WHERE id = ?', [req.params.id]);
        await db.run('UPDATE companies SET status = "active" WHERE id = ?', [pilot.company_id]);
      }

      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.get('/admin/pilots/:id/checklist', async (req, res) => {
    try {
      const checklist = await db.all('SELECT * FROM pilot_checklist WHERE pilot_id = ?', [req.params.id]);
      res.json(checklist);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.patch('/admin/pilots/:id/checklist/:stepId', async (req, res) => {
    try {
      const { status } = req.body;
      const completedAt = status === 'completed' ? new Date().toISOString() : null;
      await db.run(
        'UPDATE pilot_checklist SET status = ?, completed_at = ? WHERE id = ? AND pilot_id = ?',
        [status, completedAt, req.params.stepId, req.params.id]
      );
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- Payments ---
  router.post('/payments/pilot-setup', async (req, res) => {
    try {
      const { company_id, amount, pilot_id } = req.body;
      // Simulate Stripe/Payment flow
      console.log(`Processing ${amount} payment for Company ${company_id} (Pilot ${pilot_id})`);
      
      await db.run(
        'INSERT INTO billing (company_id, amount, plan, status) VALUES (?, ?, ?, ?)',
        [company_id, amount, 'Pilot Setup Fee', 'paid']
      );

      if (pilot_id) {
        // Automatically mark 'Setup Fee Paid' in checklist
        await db.run(
          `UPDATE pilot_checklist
           SET status = "completed", completed_at = CURRENT_TIMESTAMP
           WHERE pilot_id = ?
             AND step_name = "Setup Fee Paid"
             AND EXISTS (
               SELECT 1 FROM pilots WHERE pilots.id = pilot_checklist.pilot_id AND pilots.company_id = ?
             )`,
          [pilot_id, company_id]
        );
      }

      res.json({ success: true, transaction_id: 'sim_' + Math.random().toString(36).substring(7) });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- Pilot Success Report ---
  const getSuccessReport = async (req, res) => {
    try {
      const pilot = await db.get(
        `SELECT * FROM pilots
         WHERE id = ? AND (? = 'admin' OR company_id = ?)`,
        [req.params.id, req.auth.role, req.auth.companyId]
      );
      if (!pilot) {
        return res.status(404).json({ error: 'Pilot not found' });
      }

      const companyId = pilot.company_id;
      const startDate = pilot.start_date;
      const endDate = pilot.end_date || new Date().toISOString();

      // Interaction Volume
      const volumeResult = await db.get(
        'SELECT COUNT(*) as count FROM tasks WHERE company_id = ? AND created_at BETWEEN ? AND ?',
        [companyId, startDate, endDate]
      );
      const interactionVolume = volumeResult.count;

      // Triage Accuracy (Mock or heuristic)
      const accurateResult = await db.get(
        'SELECT COUNT(*) as count FROM tasks WHERE company_id = ? AND created_at BETWEEN ? AND ? AND result IS NOT NULL',
        [companyId, startDate, endDate]
      );
      const triageAccuracy = interactionVolume > 0 ? (accurateResult.count / interactionVolume) * 100 : 100;

      // Emergency Escalations
      const escalationResult = await db.get(
        'SELECT COUNT(*) as count FROM tasks WHERE company_id = ? AND created_at BETWEEN ? AND ? AND result LIKE "%high%"',
        [companyId, startDate, endDate]
      );
      const emergencyEscalations = escalationResult.count;

      // ROI Calculations
      const hoursSaved = interactionVolume * 0.5; // 30 mins per task
      const laborValueReclaimed = hoursSaved * 40; // $40/hr
      
      // Pilot-specific metrics from offer document
      const responseTimeImprovement = interactionVolume > 0 ? "12 hours → 30 seconds" : "N/A";
      const tenantSatisfaction = interactionVolume > 0 ? 4.8 : 0;

      res.json({
        pilot_id: pilot.id,
        company_id: companyId,
        interaction_volume: interactionVolume,
        triage_accuracy: triageAccuracy,
        emergency_escalations: emergencyEscalations,
        hours_saved: hoursSaved,
        labor_value_reclaimed: laborValueReclaimed,
        response_time_improvement: responseTimeImprovement,
        tenant_satisfaction: tenantSatisfaction,
        period: { start: startDate, end: endDate }
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  };

  router.get('/pilots/:id/success-report', getSuccessReport);
  router.get('/pilots/:id/stats', getSuccessReport);

  // ============================================================
  // AppFolio Integration Routes (Phase 1: Properties & Units)
  // ============================================================

  /**
   * GET /api/appfolio/settings
   * Get the AppFolio integration settings for a company
   */
  router.get('/appfolio/settings', async (req, res) => {
    try {
      const companyId = req.query.company_id || 1;
      const settings = await db.get(
        'SELECT id, company_id, subdomain, status, last_sync, created_at FROM appfolio_settings WHERE company_id = ?',
        [companyId]
      );
      if (!settings) {
        return res.json({
          configured: false,
          message: 'AppFolio integration is not configured yet.'
        });
      }
      res.json({ configured: true, ...settings });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * POST /api/appfolio/settings
   * Save AppFolio API credentials
   */
  router.post('/appfolio/settings', async (req, res) => {
    try {
      const { subdomain, api_key, company_id } = req.body;
      const companyId = company_id || 1;

      if (!subdomain || !api_key) {
        return res.status(400).json({ error: 'subdomain and api_key are required.' });
      }

      // Sanitize subdomain - remove protocol and path
      let cleanSubdomain = subdomain.replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/\.appfolio\.com.*$/, '').trim();

      const existing = await db.get(
        'SELECT id FROM appfolio_settings WHERE company_id = ?',
        [companyId]
      );

      if (existing) {
        await db.run(
          'UPDATE appfolio_settings SET subdomain = ?, api_key = ?, status = ? WHERE company_id = ?',
          [cleanSubdomain, api_key, 'disconnected', companyId]
        );
      } else {
        await db.run(
          'INSERT INTO appfolio_settings (company_id, subdomain, api_key, status) VALUES (?, ?, ?, ?)',
          [companyId, cleanSubdomain, api_key, 'disconnected']
        );
      }

      // Verify the connection
      const verifyResult = await appFolioSyncService.verifyConnection(companyId);

      if (verifyResult.connected) {
        await db.run(
          'UPDATE appfolio_settings SET status = ? WHERE company_id = ?',
          ['connected', companyId]
        );
      }

      res.json({
        success: true,
        connection_status: verifyResult.connected ? 'connected' : 'failed',
        ...verifyResult
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * POST /api/appfolio/sync
   * Trigger a full property and unit sync from AppFolio
   */
  router.post('/appfolio/sync', async (req, res) => {
    try {
      const companyId = req.body.company_id || 1;

      // Check if configured
      const settings = await db.get(
        'SELECT * FROM appfolio_settings WHERE company_id = ?',
        [companyId]
      );
      if (!settings) {
        return res.status(400).json({ error: 'AppFolio integration is not configured. Please set up API credentials first.' });
      }

      const result = await appFolioSyncService.syncAll(companyId);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * POST /api/appfolio/sync/new
   * Sync only new properties (not previously synced)
   */
  router.post('/appfolio/sync/new', async (req, res) => {
    try {
      const companyId = req.body.company_id || 1;
      const result = await appFolioSyncService.syncNewOnly(companyId);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * GET /api/appfolio/properties
   * List all synced AppFolio properties
   */
  router.get('/appfolio/properties', async (req, res) => {
    try {
      const companyId = req.query.company_id || 1;
      const properties = await db.all(
        'SELECT * FROM appfolio_properties WHERE company_id = ? ORDER BY name ASC',
        [companyId]
      );
      res.json({
        total: properties.length,
        properties
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * GET /api/appfolio/properties/:id/units
   * List synced units for a specific AppFolio property
   */
  router.get('/appfolio/properties/:id/units', async (req, res) => {
    try {
      const companyId = req.query.company_id || 1;
      const propertyId = req.params.id;

      const property = await db.get(
        'SELECT * FROM appfolio_properties WHERE id = ? AND company_id = ?',
        [propertyId, companyId]
      );
      if (!property) {
        return res.status(404).json({ error: 'Property not found' });
      }

      const units = await db.all(
        'SELECT * FROM appfolio_units WHERE property_id = ? AND company_id = ? ORDER BY name ASC',
        [propertyId, companyId]
      );

      res.json({
        property,
        total_units: units.length,
        units
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * GET /api/appfolio/units
   * Search/filter all synced units across properties
   */
  router.get('/appfolio/units', async (req, res) => {
    try {
      const companyId = req.query.company_id || 1;
      const { status, property_id, min_rent, max_rent, bedrooms } = req.query;
      
      let query = 'SELECT u.*, p.name as property_name FROM appfolio_units u LEFT JOIN appfolio_properties p ON p.id = u.property_id WHERE u.company_id = ?';
      const params = [companyId];

      if (status) {
        query += ' AND u.status = ?';
        params.push(status);
      }
      if (property_id) {
        query += ' AND u.property_id = ?';
        params.push(property_id);
      }
      if (min_rent) {
        query += ' AND u.rent >= ?';
        params.push(parseFloat(min_rent));
      }
      if (max_rent) {
        query += ' AND u.rent <= ?';
        params.push(parseFloat(max_rent));
      }
      if (bedrooms) {
        query += ' AND u.bedrooms = ?';
        params.push(parseInt(bedrooms));
      }

      query += ' ORDER BY p.name ASC, u.name ASC';
      const units = await db.all(query, params);

      res.json({
        total: units.length,
        units
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * GET /api/appfolio/sync-logs
   * View sync history
   */
  router.get('/appfolio/sync-logs', async (req, res) => {
    try {
      const companyId = req.query.company_id || 1;
      const logs = await db.all(
        'SELECT * FROM sync_log WHERE company_id = ? AND integration_name = ? ORDER BY started_at DESC LIMIT 20',
        [companyId, 'AppFolio']
      );
      res.json(logs);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * POST /api/appfolio/import
   * Import a synced AppFolio property into the local properties table
   */
  router.post('/appfolio/import', async (req, res) => {
    try {
      const { appfolio_property_id, company_id } = req.body;
      const companyId = company_id || 1;

      if (!appfolio_property_id) {
        return res.status(400).json({ error: 'appfolio_property_id is required.' });
      }

      const result = await appFolioSyncService.importPropertyToLocal(companyId, appfolio_property_id);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * DELETE /api/appfolio/settings
   * Disconnect and remove AppFolio integration settings
   */
  router.delete('/appfolio/settings', async (req, res) => {
    try {
      const companyId = req.body.company_id || req.query.company_id || 1;
      await db.run('DELETE FROM appfolio_settings WHERE company_id = ?', [companyId]);
      // Optionally clean up synced data
      // await db.run('DELETE FROM appfolio_units WHERE company_id = ?', [companyId]);
      // await db.run('DELETE FROM appfolio_properties WHERE company_id = ?', [companyId]);
      res.json({ success: true, message: 'AppFolio integration disconnected.' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================================
  // AppFolio Webhook Receiver
  // ============================================================

  /**
   * POST /api/integrations/appfolio/webhooks
   * Receive webhooks from AppFolio (work order status changes, etc.)
   * Logs the payload and updates local work order status if applicable.
   */
  router.post('/integrations/appfolio/webhooks', async (req, res) => {
    try {
      const body = req.body;
      console.log('AppFolio Webhook received:', JSON.stringify(body, null, 2));

      // Determine event type
      const eventType = body.event_type || body.type || body.event || 'unknown';
      const payload = body.payload || body.data || body;

      // If it's a work order status update, sync it locally
      if (eventType.includes('work_order') || payload?.work_order || payload?.status) {
        const woData = payload.work_order || payload;
        const appfolioWoId = woData.id || woData.work_order_id;

        if (appfolioWoId) {
          const localWo = await db.get(
            'SELECT id FROM appfolio_work_orders WHERE appfolio_id = ? AND company_id = ?',
            [appfolioWoId, req.auth.companyId]
          );

          if (localWo) {
            const updates = [];
            const params = [];

            if (woData.status) { updates.push('status = ?'); params.push(woData.status); }
            if (woData.priority) { updates.push('priority = ?'); params.push(woData.priority); }
            if (woData.assigned_to) { updates.push('assigned_to = ?'); params.push(woData.assigned_to); }
            if (woData.completed_date) { updates.push('completed_date = ?'); params.push(woData.completed_date); }
            if (woData.notes) { updates.push('notes = ?'); params.push(woData.notes); }
            if (woData.resolution) { updates.push('resolution = ?'); params.push(woData.resolution); }
            if (woData.actual_cost !== undefined) { updates.push('actual_cost = ?'); params.push(woData.actual_cost); }

            if (updates.length > 0) {
              updates.push('synced_at = CURRENT_TIMESTAMP');
              params.push(localWo.id, req.auth.companyId);
              await db.run(
                `UPDATE appfolio_work_orders SET ${updates.join(', ')} WHERE id = ? AND company_id = ?`,
                params
              );
              console.log(`Webhook: Updated local work order ${localWo.id} from AppFolio`);
            }
          } else {
            console.log(`Webhook: Work order ${appfolioWoId} not found locally. Storing as reference.`);
            await db.run(
              `INSERT INTO appfolio_work_orders (company_id, appfolio_id, title, description, priority, category, status, notes, synced_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
              [req.auth.companyId, appfolioWoId, woData.title || 'Webhook Work Order', woData.description || '', 
               woData.priority || 'normal', woData.category || 'Maintenance', 
               woData.status || 'open', woData.notes || 'Received via AppFolio webhook']
            );
          }
        }
      }

      // Always acknowledge receipt
      res.json({ 
        success: true, 
        event: eventType,
        processed: true,
        message: 'Webhook received and processed by Prop Pulse.'
      });

      // Trigger internal event
      await triggerWebhooks('appfolio_webhook', { event: eventType, payload }, body.company_id || 1);
    } catch (err) {
      console.error('AppFolio Webhook Error:', err.message);
      // Always return 200 to acknowledge receipt even on error
      res.json({ 
        success: false, 
        error: err.message,
        message: 'Webhook received but processing encountered an error.'
      });
    }
  });

  // ============================================================
  // Phase 2: AppFolio Tenant Verification
  // ============================================================

  /**
   * POST /api/appfolio/verify-tenant
   * Verify a tenant exists in an AppFolio property
   */
  router.post('/appfolio/verify-tenant', async (req, res) => {
    try {
      const { email, property_id, company_id } = req.body;
      const companyId = company_id || 1;

      if (!email || !property_id) {
        return res.status(400).json({ error: 'email and property_id are required.' });
      }

      const result = await appFolioSyncService.verifyTenant(companyId, email, property_id);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================================
  // Phase 2: AppFolio Work Order Routes
  // ============================================================

  /**
   * GET /api/appfolio/work-orders
   * List synced work orders with optional filtering
   */
  router.get('/appfolio/work-orders', async (req, res) => {
    try {
      const companyId = req.query.company_id || 1;
      const { status, priority, property_id } = req.query;

      let query = 'SELECT wo.*, mr.issue as original_issue, mr.tenant_name, p.name as property_name FROM appfolio_work_orders wo LEFT JOIN maintenance_requests mr ON mr.id = wo.maintenance_request_id LEFT JOIN properties p ON p.id = mr.property_id WHERE wo.company_id = ?';
      const params = [companyId];

      if (status) {
        query += ' AND wo.status = ?';
        params.push(status);
      }
      if (priority) {
        query += ' AND wo.priority = ?';
        params.push(priority);
      }
      if (property_id) {
        query += ' AND mr.property_id = ?';
        params.push(property_id);
      }

      query += ' ORDER BY wo.created_at DESC LIMIT 100';
      const workOrders = await db.all(query, params);
      res.json({ total: workOrders.length, work_orders: workOrders });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * GET /api/appfolio/work-orders/:id
   * Get a single work order by local ID
   */
  router.get('/appfolio/work-orders/:id', async (req, res) => {
    try {
      const companyId = req.query.company_id || 1;
      const wo = await db.get(
        'SELECT wo.*, mr.issue as original_issue, mr.tenant_name, p.name as property_name FROM appfolio_work_orders wo LEFT JOIN maintenance_requests mr ON mr.id = wo.maintenance_request_id LEFT JOIN properties p ON p.id = mr.property_id WHERE wo.id = ? AND wo.company_id = ?',
        [req.params.id, companyId]
      );
      if (!wo) return res.status(404).json({ error: 'Work order not found' });
      res.json(wo);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * POST /api/appfolio/work-orders/sync-status
   * Sync work order status from AppFolio to local DB
   */
  router.post('/appfolio/work-orders/sync-status', async (req, res) => {
    try {
      const { work_order_id, company_id } = req.body;
      const companyId = company_id || 1;
      const result = await appFolioSyncService.syncWorkOrderStatus(companyId, work_order_id);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * POST /api/appfolio/work-orders/sync-pending
   * Bulk sync all pending/failed work orders to AppFolio
   */
  router.post('/appfolio/work-orders/sync-pending', async (req, res) => {
    try {
      const companyId = req.body.company_id || 1;
      const result = await appFolioSyncService.syncPendingWorkOrders(companyId);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * POST /api/appfolio/work-orders/retry/:id
   * Retry creating a single failed work order
   */
  router.post('/appfolio/work-orders/retry/:id', async (req, res) => {
    try {
      const companyId = req.body.company_id || 1;
      const localWo = await db.get(
        'SELECT * FROM appfolio_work_orders WHERE id = ? AND company_id = ?',
        [req.params.id, companyId]
      );
      if (!localWo) return res.status(404).json({ error: 'Work order not found' });

      const triageData = {
        priority: localWo.priority,
        category: localWo.category,
        escalation: localWo.escalation || '',
        instructions: localWo.instructions || ''
      };
      const result = await appFolioSyncService.createWorkOrder(
        companyId, localWo.maintenance_request_id, triageData
      );
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================================
  // Outbound Email Routes
  // ============================================================

  /**
   * POST /api/outbound/send
   * Send a single email
   * Body: { to, subject, body, html?, company_id? }
   */
  router.post('/outbound/send', async (req, res) => {
    try {
      const { to, subject, body, html, company_id } = req.body;
      const companyId = company_id || 1;

      if (!to || !subject || !body) {
        return res.status(400).json({ error: 'Missing required fields: to, subject, body' });
      }

      const result = await emailService.send(to, subject, body, { companyId, html });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * POST /api/outbound/batch
   * Send multiple personalized emails at once
   * Body: { emails: [{ to, subject, body, html? }], company_id? }
   */
  router.post('/outbound/batch', async (req, res) => {
    try {
      const { emails, company_id } = req.body;
      const companyId = company_id || 1;

      if (!Array.isArray(emails) || emails.length === 0) {
        return res.status(400).json({ error: 'emails array is required and must not be empty.' });
      }

      // Validate all emails have required fields before sending
      const validationErrors = emails
        .map((e, i) => (!e.to || !e.subject || !e.body) ? `Index ${i}: missing to, subject, or body` : null)
        .filter(Boolean);

      if (validationErrors.length > 0) {
        return res.status(400).json({ error: 'Validation failed', details: validationErrors });
      }

      const result = await emailService.sendBatch(emails, { companyId });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * GET /api/outbound/logs
   * View email delivery logs with optional filtering
   */
  router.get('/outbound/logs', async (req, res) => {
    try {
      const companyId = req.query.company_id || 1;
      const { status, batch_id, to, limit } = req.query;
      const logs = await emailService.getLogs(companyId, { status, batch_id, to, limit: limit || 50 });
      res.json({ total: logs.length, logs });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * GET /api/outbound/stats
   * Get email delivery statistics
   */
  router.get('/outbound/stats', async (req, res) => {
    try {
      const companyId = req.query.company_id || 1;
      const stats = await emailService.getStats(companyId);
      res.json(stats);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * POST /api/outbound/settings
   * Save SMTP settings for email sending
   */
  router.post('/outbound/settings', async (req, res) => {
    try {
      const { company_id, host, port, secure, user, pass, from_name, from_email } = req.body;
      const companyId = company_id || 1;

      const result = await emailService.saveSettings(companyId, {
        host, port, secure, user, pass, from_name, from_email
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * GET /api/outbound/settings
   * Get current SMTP settings (without password)
   */
  router.get('/outbound/settings', async (req, res) => {
    try {
      const companyId = req.query.company_id || 1;
      const settings = await db.get(
        'SELECT id, company_id, host, port, secure, from_name, from_email, created_at FROM email_settings WHERE company_id = ?',
        [companyId]
      );
      if (!settings) {
        return res.json({ configured: false, message: 'No email settings configured. Using Ethereal test mode.' });
      }
      res.json({ configured: true, ...settings });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}

module.exports = setupRoutes;
