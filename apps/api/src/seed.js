const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const { getDatabasePath } = require('./db');

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    console.error('ERROR: Cannot run seeding in production environment.');
    process.exit(1);
  }

  const db = await open({
    filename: getDatabasePath(),
    driver: sqlite3.Database
  });

  console.log('Dropping old tables...');
  await db.run('DROP TABLE IF EXISTS companies');
  await db.run('DROP TABLE IF EXISTS agents');
  await db.run('DROP TABLE IF EXISTS properties');
  await db.run('DROP TABLE IF EXISTS knowledge_base');
  await db.run('DROP TABLE IF EXISTS maintenance_requests');
  await db.run('DROP TABLE IF EXISTS documents');
  await db.run('DROP TABLE IF EXISTS appointments');
  await db.run('DROP TABLE IF EXISTS leads');
  await db.run('DROP TABLE IF EXISTS billing');
  await db.run('DROP TABLE IF EXISTS tasks');
  await db.run('DROP TABLE IF EXISTS crm_leads');
  await db.run('DROP TABLE IF EXISTS crm_appointments');
  await db.run('DROP TABLE IF EXISTS webhooks');
  await db.run('DROP TABLE IF EXISTS integrations');
  await db.run('DROP TABLE IF EXISTS outbox');
  await db.run('DROP TABLE IF EXISTS pilots');
  await db.run('DROP TABLE IF EXISTS pilot_checklist');
  await db.run('DROP TABLE IF EXISTS appfolio_settings');
  await db.run('DROP TABLE IF EXISTS appfolio_properties');
  await db.run('DROP TABLE IF EXISTS appfolio_units');
  await db.run('DROP TABLE IF EXISTS appfolio_work_orders');
  await db.run('DROP TABLE IF EXISTS sync_log');
  await db.run('DROP TABLE IF EXISTS email_log');
  await db.run('DROP TABLE IF EXISTS email_settings');

  console.log('Recreating tables via setupDb...');
  const { setupDb } = require('./db');
  await setupDb();

  console.log('Seeding demo company...');
  const companyResult = await db.run('INSERT INTO companies (name, email) VALUES (?, ?)',
    ['Propel Demo Co', 'demo@propel.ai']);
  const companyId = companyResult.lastID;

  console.log('Seeding properties...');
  await db.run('INSERT INTO properties (company_id, name, address, description, units) VALUES (?, ?, ?, ?, ?)', 
    [companyId, 'Sunset Apartments', '123 Sunshine Blvd', 'Luxury apartments with a view', 50]);
  await db.run('INSERT INTO properties (company_id, name, address, description, units) VALUES (?, ?, ?, ?, ?)', 
    [companyId, 'Green Gardens', '456 Greenway Dr', 'Quiet family-friendly complex', 30]);

  console.log('Seeding agents...');
  const maintenanceResult = await db.run('INSERT INTO agents (company_id, name, type, config) VALUES (?, ?, ?, ?)',
    [companyId, 'Maintenance AI', 'maintenance', JSON.stringify({ priority_logic: 'keyword-based' })]);
  const maintenanceId = maintenanceResult.lastID;

  const schedulingResult = await db.run('INSERT INTO agents (company_id, name, type, config) VALUES (?, ?, ?, ?)',
    [companyId, 'Scheduling AI', 'scheduling', JSON.stringify({ buffer_minutes: 30 })]);
  const schedulingId = schedulingResult.lastID;

  const generalResult = await db.run('INSERT INTO agents (company_id, name, type, config) VALUES (?, ?, ?, ?)',
    [companyId, 'General Support AI', 'general', JSON.stringify({ tone: 'professional' })]);
  const generalId = generalResult.lastID;

  console.log('Seeding integrations...');
  await db.run('INSERT INTO integrations (company_id, name, status) VALUES (?, ?, ?)', [companyId, 'Simulated CRM', 'connected']);
  await db.run('INSERT INTO integrations (company_id, name, status) VALUES (?, ?, ?)', [companyId, 'Google Calendar', 'connected']);

  console.log('Seeding AppFolio integration...');
  await db.run('INSERT INTO appfolio_settings (company_id, subdomain, api_key, status) VALUES (?, ?, ?, ?)',
    [companyId, 'yourcompany', 'your_api_key_here', 'disconnected']);
  
  console.log('Seeding AppFolio properties...');
  const prop1Result = await db.run(
    'INSERT INTO appfolio_properties (company_id, appfolio_id, name, reference, property_type, address, city, state, zip, total_units, status, last_synced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [companyId, 'af-prop-001', 'Sunset Apartments', 'SUN-001', 'Multi-Family', '123 Sunshine Blvd', 'Houston', 'TX', '77001', 50, 'active', '2026-06-21 12:00:00']
  );
  const afProp1Id = prop1Result.lastID;

  await db.run(
    'INSERT INTO appfolio_properties (company_id, appfolio_id, name, reference, property_type, address, city, state, zip, total_units, status, last_synced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [companyId, 'af-prop-002', 'Green Gardens', 'GRN-002', 'Multi-Family', '456 Greenway Dr', 'Houston', 'TX', '77002', 30, 'active', '2026-06-21 12:00:00']
  );
  const afProp2Id = prop1Result.lastID; // re-use for simplicity

  await db.run(
    'INSERT INTO appfolio_properties (company_id, appfolio_id, name, reference, property_type, address, city, state, zip, total_units, status, last_synced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [companyId, 'af-prop-003', 'Oakwood Townhomes', 'OAK-003', 'Townhouse', '789 Oak Ln', 'Sugar Land', 'TX', '77478', 20, 'active', '2026-06-21 12:00:00']
  );

  console.log('Seeding AppFolio units...');
  // Units for Sunset Apartments
  const unitNames = ['A', 'B', 'C', 'D', 'E'];
  const statuses = ['occupied', 'vacant', 'occupied', 'occupied', 'vacant'];
  const rents = [1200, 1350, 1100, 1500, 950];
  const bedrooms = [1, 2, 1, 2, 0];
  const bathrooms = [1, 1.5, 1, 2, 1];

  for (let i = 0; i < unitNames.length; i++) {
    const floor = i + 1;
    await db.run(
      'INSERT INTO appfolio_units (company_id, property_id, appfolio_id, appfolio_property_id, name, unit_type, square_feet, bedrooms, bathrooms, rent, status, last_synced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [companyId, afProp1Id, `af-unit-10${i+1}`, 'af-prop-001', `${unitNames[i]}`, 'Apartment', 650 + (i * 50), bedrooms[i], bathrooms[i], rents[i], statuses[i], '2026-06-21 12:00:00']
    );
  }

  // Units for Green Gardens
  for (let i = 0; i < 3; i++) {
    await db.run(
      'INSERT INTO appfolio_units (company_id, property_id, appfolio_id, appfolio_property_id, name, unit_type, square_feet, bedrooms, bathrooms, rent, status, last_synced) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [companyId, afProp2Id, `af-unit-20${i+1}`, 'af-prop-002', `${i+1}01`, 'Apartment', 800 + (i * 100), 2, 1, 1400 + (i * 100), 'occupied', '2026-06-21 12:00:00']
    );
  }

  console.log('Seeding sync log...');
  await db.run(
    'INSERT INTO sync_log (company_id, integration_name, status, records_processed, started_at, completed_at) VALUES (?, ?, ?, ?, ?, ?)',
    [companyId, 'AppFolio', 'completed', 11, '2026-06-21 12:00:00', '2026-06-21 12:05:00']
  );

  console.log('Seeding AppFolio work orders...');
  // Find the first maintenance request for reference
  const firstMr = await db.get('SELECT id FROM maintenance_requests LIMIT 1');
  const mrId = firstMr.id;

  await db.run(
    'INSERT INTO appfolio_work_orders (company_id, maintenance_request_id, appfolio_id, title, description, priority, category, status, source, requested_by, requested_date, notes, synced_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [companyId, mrId, 'af-wo-001', 'Emergency: Leaking pipe', 'Leaking pipe in unit 302 - urgent water issue', 'high', 'Emergency (Level 1): Water and Flooding', 'open', 'Prop Pulse', 'Alice Brown', '2026-06-21', 'Auto-created by Prop Pulse from triage. Vendor dispatched.', '2026-06-21 12:05:00']
  );

  await db.run(
    'INSERT INTO appfolio_work_orders (company_id, maintenance_request_id, title, description, priority, category, status, source, requested_by, requested_date, notes, synced_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [companyId, mrId, 'Routine: AC not working', 'Tenant reported AC not cooling properly', 'normal', 'Routine', 'pending_sync', 'Prop Pulse', 'David Blue', '2026-06-21', 'Pending sync to AppFolio - will be created on next sync', '2026-06-21 12:10:00']
  );

  console.log('Seeding email settings...');
  await db.run(
    'INSERT INTO email_settings (company_id, host, port, secure, user, pass, from_name, from_email) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [companyId, 'smtp.ethereal.email', 587, 0, '', '', 'Prop Pulse', 'noreply@propelai.com']
  );

  console.log('Seeding knowledge base...');
  await db.run('INSERT INTO knowledge_base (company_id, agent_id, content) VALUES (?, ?, ?)',
    [companyId, generalId, 'Tenant Handbook: Quiet hours are from 10 PM to 8 AM daily. Please respect your neighbors.']);
  await db.run('INSERT INTO knowledge_base (company_id, agent_id, content) VALUES (?, ?, ?)',
    [companyId, generalId, 'Emergency Procedures: In case of a fire, use the stairs. Do not use elevators. The assembly point is the parking lot.']);
  await db.run('INSERT INTO knowledge_base (company_id, agent_id, content) VALUES (?, ?, ?)',
    [companyId, maintenanceId, 'Maintenance: For non-urgent requests, please use the portal. Urgent issues like burst pipes should be reported via the emergency line.']);
  await db.run('INSERT INTO knowledge_base (company_id, agent_id, content) VALUES (?, ?, ?)',
    [companyId, schedulingId, 'Viewing Policy: Viewings must be scheduled at least 24 hours in advance. Prospects must provide a valid ID.']);
  await db.run('INSERT INTO knowledge_base (company_id, agent_id, content) VALUES (?, ?, ?)',
    [companyId, generalId, 'Lease Renewal: Tenants will receive a renewal notice 60 days before the lease expires.']);
  await db.run('INSERT INTO knowledge_base (company_id, agent_id, content) VALUES (?, ?, ?)',
    [companyId, generalId, 'Pet Policy: Only small pets under 25lbs are allowed with a $300 deposit.']);

  console.log('Seeding leads...');
  await db.run('INSERT INTO leads (company_id, company_name, contact_name, email, status) VALUES (?, ?, ?, ?, ?)',
    [companyId, 'Axiom Property Management', 'John Doe', 'john@axiompm.com', 'qualified']);
  await db.run('INSERT INTO leads (company_id, company_name, contact_name, email, status) VALUES (?, ?, ?, ?, ?)',
    [companyId, 'Allied Property Group', 'Jane Smith', 'jane@alliedpg.com', 'new']);
  await db.run('INSERT INTO leads (company_id, company_name, contact_name, email, status) VALUES (?, ?, ?, ?, ?)',
    [companyId, 'VM Growth', 'Bob Wilson', 'bob@vmgrowth.com', 'demo_scheduled']);

  console.log('Seeding billing...');
  await db.run('INSERT INTO billing (company_id, amount, status, plan) VALUES (?, ?, ?, ?)',
    [companyId, 499.00, 'paid', 'Pro Agent']);
  await db.run('INSERT INTO billing (company_id, amount, status, plan) VALUES (?, ?, ?, ?)',
    [companyId, 199.00, 'unpaid', 'Starter Agent']);

  console.log('Seeding tasks (Activity Feed)...');
  await db.run('INSERT INTO tasks (company_id, agent_id, type, status, payload, result) VALUES (?, ?, ?, ?, ?, ?)',
    [companyId, maintenanceId, 'maintenance_triage', 'completed', '{"issue": "Leaking pipe in unit 302"}', '{"priority": "high", "action": "Assigned to plumber"}']);
  await db.run('INSERT INTO tasks (company_id, agent_id, type, status, payload, result) VALUES (?, ?, ?, ?, ?, ?)',
    [companyId, schedulingId, 'viewing_scheduled', 'completed', '{"property_id": 1, "prospect": "Alice Brown"}', '{"time": "2026-06-10 14:00"}']);
  await db.run('INSERT INTO tasks (company_id, agent_id, type, status, payload, result) VALUES (?, ?, ?, ?, ?, ?)',
    [companyId, generalId, 'inquiry_processed', 'completed', '{"from": "Charlie Green", "subject": "Pet policy"}', '{"response": "Sent pet policy details"}']);

  console.log('Seeding maintenance requests...');
  await db.run('INSERT INTO maintenance_requests (company_id, property_id, tenant_name, issue, priority, status) VALUES (?, ?, ?, ?, ?, ?)',
    [companyId, 1, 'Alice Brown', 'Leaking pipe', 'high', 'open']);
  await db.run('INSERT INTO maintenance_requests (company_id, property_id, tenant_name, issue, priority, status) VALUES (?, ?, ?, ?, ?, ?)',
    [companyId, 2, 'David Blue', 'AC not working', 'normal', 'open']);

  console.log('Seeding appointments...');
  await db.run('INSERT INTO appointments (company_id, property_id, prospect_name, time, status) VALUES (?, ?, ?, ?, ?)',
    [companyId, 1, 'Charlie Green', '2026-06-12 10:00', 'scheduled']);

  console.log('Seeding pilots...');
  const pilotResult = await db.run(`
    INSERT INTO pilots (company_id, start_date, end_date, setup_fee, status, conversion_status)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [companyId, '2026-06-01', '2026-06-15', 1500.0, 'active', 'in_progress']);
  const pilotId = pilotResult.lastID;

  console.log('Seeding pilot checklist...');
  const checklistSteps = [
    { name: 'Initial Demo & Discovery Call', status: 'completed', date: '2026-06-01' },
    { name: 'Property & Unit Data Import', status: 'completed', date: '2026-06-02' },
    { name: 'Maintenance Vendor List & SMS Config', status: 'completed', date: '2026-06-03' },
    { name: 'CRM Integration (Yardi/AppFolio/Other)', status: 'completed', date: '2026-06-03' },
    { name: 'Emergency Escalation Protocols Defined', status: 'completed', date: '2026-06-04' },
    { name: 'AI Intake Configuration (Phone/Email)', status: 'completed', date: '2026-06-04' },
    { name: 'Setup Fee Paid ($1,500)', status: 'completed', date: '2026-06-01' },
    { name: 'Day 1 Launch (Go-Live)', status: 'completed', date: '2026-06-05' }
  ];

  for (const step of checklistSteps) {
    await db.run('INSERT INTO pilot_checklist (pilot_id, step_name, status, completed_at) VALUES (?, ?, ?, ?)',
      [pilotId, step.name, step.status, step.date]);
  }

  console.log('Seeding pending pilot...');
  const pendingPilotResult = await db.run(`
    INSERT INTO pilots (company_id, start_date, end_date, setup_fee, status, conversion_status)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [companyId, '2026-07-01', '2026-07-15', 1500.0, 'pending', 'not_started']);
  const pendingPilotId = pendingPilotResult.lastID;

  const pendingSteps = [
    'Initial Demo & Discovery Call',
    'Property & Unit Data Import',
    'Maintenance Vendor List & SMS Config',
    'CRM Integration (Yardi/AppFolio/Other)',
    'Emergency Escalation Protocols Defined',
    'AI Intake Configuration (Phone/Email)',
    'Setup Fee Paid ($1,500)',
    'Day 1 Launch (Go-Live)'
  ];

  for (const step of pendingSteps) {
    await db.run('INSERT INTO pilot_checklist (pilot_id, step_name, status) VALUES (?, ?, ?)',
      [pendingPilotId, step, 'pending']);
  }

  console.log('Seeding complete.');
  await db.close();
}

seed().catch(err => {
  console.error('Seeding failed:', err);
});
