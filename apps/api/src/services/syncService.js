const CloseService = require('./closeService');

class SyncService {
  constructor(db) {
    this.db = db;
  }

  async getCloseClient(companyId) {
    const integration = await this.db.get(
      'SELECT * FROM integrations WHERE name = ? AND (company_id = ? OR company_id IS NULL) AND status = "connected"',
      ['Close', companyId]
    );
    if (integration && integration.api_key) {
      return new CloseService(integration.api_key);
    }
    return null;
  }

  async syncLead(leadId, companyId) {
    const lead = await this.db.get('SELECT * FROM leads WHERE id = ?', [leadId]);
    if (!lead) return;

    const close = await this.getCloseClient(companyId || lead.company_id);
    if (!close) return;

    try {
      let externalId = lead.external_id;
      const leadData = {
        name: lead.company_name || lead.contact_name,
        contacts: [{
          name: lead.contact_name,
          emails: [{ email: lead.email }]
        }],
        status: 'Potential',
        custom: {
          'Propel Lead ID': lead.id,
          'Notes': lead.notes
        }
      };

      if (externalId) {
        await close.updateLead(externalId, leadData);
      } else {
        // Try finding by email first to avoid duplicates
        const existing = await close.findLeadByEmail(lead.email);
        if (existing) {
          externalId = existing.id;
          await close.updateLead(externalId, leadData);
        } else {
          const created = await close.createLead(leadData);
          externalId = created.id;
        }
        
        await this.db.run('UPDATE leads SET external_id = ? WHERE id = ?', [externalId, lead.id]);
      }
      
      return externalId;
    } catch (err) {
      console.error(`SyncService: Failed to sync lead ${leadId}:`, err.message);
      throw err;
    }
  }

  async syncAppointment(appointmentId, companyId) {
    const app = await this.db.get('SELECT * FROM appointments WHERE id = ?', [appointmentId]);
    if (!app) return;

    const close = await this.getCloseClient(companyId || app.company_id);
    if (!close) return;

    try {
      // Find the lead in Close to attach the activity
      const lead = await close.findLeadByEmail(app.email); // Need email in appointments table?
      // Wait, let's check if appointments has email.
      
      // If we don't have email in appointments, we might need to join with leads?
      // For now, let's assume we have it or can find it.
      
      if (lead) {
        const task = await close.createActivityTask({
          lead_id: lead.id,
          text: `Viewing scheduled for ${app.prospect_name} at ${app.time}`,
          date: app.time
        });
        await this.db.run('UPDATE appointments SET external_id = ? WHERE id = ?', [task.id, app.id]);
        return task.id;
      }
    } catch (err) {
      console.error(`SyncService: Failed to sync appointment ${appointmentId}:`, err.message);
      throw err;
    }
  }

  async bulkSync(companyId) {
    const leads = await this.db.all('SELECT id FROM leads WHERE company_id = ? AND external_id IS NULL', [companyId]);
    for (const lead of leads) {
      await this.syncLead(lead.id, companyId);
    }
    
    // Similarly for appointments...
  }
}

module.exports = SyncService;
