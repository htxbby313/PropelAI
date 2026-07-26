/**
 * AppFolioSyncService
 * Orchestrates syncing of properties and units from AppFolio to local DB.
 * Phase 1: Properties & Units
 */

const AppFolioService = require('./appfolioService');

class AppFolioSyncService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Get the AppFolio client for a company
   */
  async getClient(companyId) {
    const settings = await this.db.get(
      'SELECT * FROM appfolio_settings WHERE company_id = ?',
      [companyId]
    );
    if (!settings || !settings.api_key || !settings.subdomain) {
      return null;
    }
    return new AppFolioService(settings.subdomain, settings.api_key);
  }

  /**
   * Verify connection to AppFolio
   */
  async verifyConnection(companyId) {
    const client = await this.getClient(companyId);
    if (!client) {
      return { connected: false, error: 'AppFolio not configured. Please add API credentials.' };
    }
    return await client.verifyConnection();
  }

  /**
   * Full sync: properties → units → store locally
   */
  async syncAll(companyId) {
    const logId = await this._startSyncLog(companyId);
    
    try {
      const client = await this.getClient(companyId);
      if (!client) {
        throw new Error('AppFolio not configured. Please add API credentials.');
      }

      // Step 1: Fetch all properties from AppFolio
      const properties = await client.fetchProperties();
      console.log(`AppFolio Sync: Fetched ${properties.length} properties for company ${companyId}`);

      let totalUnits = 0;
      let propertiesSynced = 0;
      let unitsSynced = 0;

      // Step 2: Upsert each property
      for (const prop of properties) {
        const existingProp = await this.db.get(
          'SELECT id FROM appfolio_properties WHERE appfolio_id = ? AND company_id = ?',
          [prop.appfolio_id, companyId]
        );

        if (existingProp) {
          await this.db.run(`
            UPDATE appfolio_properties 
            SET name = ?, reference = ?, property_type = ?, address = ?, 
                city = ?, state = ?, zip = ?, total_units = ?, 
                raw_data = ?, last_synced = CURRENT_TIMESTAMP
            WHERE id = ? AND company_id = ?
          `, [
            prop.name, prop.reference, prop.property_type, prop.address,
            prop.city, prop.state, prop.zip, prop.total_units,
            prop.raw_data, existingProp.id, companyId
          ]);
        } else {
          await this.db.run(`
            INSERT INTO appfolio_properties 
              (company_id, appfolio_id, name, reference, property_type, address, 
               city, state, zip, total_units, raw_data, last_synced)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
          `, [
            companyId, prop.appfolio_id, prop.name, prop.reference, prop.property_type,
            prop.address, prop.city, prop.state, prop.zip, prop.total_units,
            prop.raw_data
          ]);
        }
        propertiesSynced++;

        // Step 3: Fetch units for this property
        try {
          const units = await client.fetchUnits(prop.appfolio_id);
          totalUnits += units.length;

          for (const unit of units) {
            // Get the local property ID
            const localProp = await this.db.get(
              'SELECT id FROM appfolio_properties WHERE appfolio_id = ? AND company_id = ?',
              [prop.appfolio_id, companyId]
            );
            if (!localProp) continue;

            const existingUnit = await this.db.get(
              'SELECT id FROM appfolio_units WHERE appfolio_id = ? AND company_id = ?',
              [unit.appfolio_id, companyId]
            );

            if (existingUnit) {
              await this.db.run(`
                UPDATE appfolio_units 
                SET property_id = ?, name = ?, unit_type = ?, square_feet = ?,
                    bedrooms = ?, bathrooms = ?, rent = ?, status = ?,
                    raw_data = ?, last_synced = CURRENT_TIMESTAMP
                WHERE id = ? AND company_id = ?
              `, [
                localProp.id, unit.name, unit.unit_type, unit.square_feet,
                unit.bedrooms, unit.bathrooms, unit.rent, unit.status,
                unit.raw_data, existingUnit.id, companyId
              ]);
            } else {
              await this.db.run(`
                INSERT INTO appfolio_units 
                  (company_id, property_id, appfolio_id, appfolio_property_id, name, 
                   unit_type, square_feet, bedrooms, bathrooms, rent, status, 
                   raw_data, last_synced)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
              `, [
                companyId, localProp.id, unit.appfolio_id, unit.appfolio_property_id,
                unit.name, unit.unit_type, unit.square_feet, unit.bedrooms,
                unit.bathrooms, unit.rent, unit.status, unit.raw_data
              ]);
            }
            unitsSynced++;
          }
        } catch (unitErr) {
          console.error(`AppFolio Sync: Failed to fetch units for property ${prop.appfolio_id}:`, unitErr.message);
          // Continue with next property rather than aborting entire sync
        }
      }

      // Step 4: Update settings with last sync time
      await this.db.run(
        'UPDATE appfolio_settings SET status = ?, last_sync = CURRENT_TIMESTAMP WHERE company_id = ?',
        ['connected', companyId]
      );

      // Step 5: Mark sync log as completed
      await this.db.run(`
        UPDATE sync_log 
        SET status = 'completed', records_processed = ?, completed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [propertiesSynced + unitsSynced, logId]);

      return {
        success: true,
        properties_synced: propertiesSynced,
        units_synced: unitsSynced,
        total_units: totalUnits
      };
    } catch (error) {
      // Mark sync log as failed
      await this.db.run(`
        UPDATE sync_log 
        SET status = 'failed', error = ?, completed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [error.message, logId]);

      throw error;
    }
  }

  /**
   * Partial sync: sync only properties that have never been synced
   */
  async syncNewOnly(companyId) {
    const logId = await this._startSyncLog(companyId);

    try {
      const client = await this.getClient(companyId);
      if (!client) {
        throw new Error('AppFolio not configured. Please add API credentials.');
      }

      // Get existing property IDs
      const existingProps = await this.db.all(
        'SELECT appfolio_id FROM appfolio_properties WHERE company_id = ?',
        [companyId]
      );
      const existingIds = new Set(existingProps.map(p => p.appfolio_id));

      const properties = await client.fetchProperties();
      const newProperties = properties.filter(p => !existingIds.has(p.appfolio_id));

      let unitsSynced = 0;
      for (const prop of newProperties) {
        await this.db.run(`
          INSERT INTO appfolio_properties 
            (company_id, appfolio_id, name, reference, property_type, address, 
             city, state, zip, total_units, raw_data, last_synced)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `, [
          companyId, prop.appfolio_id, prop.name, prop.reference, prop.property_type,
          prop.address, prop.city, prop.state, prop.zip, prop.total_units,
          prop.raw_data
        ]);

        // Fetch units for new properties
        try {
          const units = await client.fetchUnits(prop.appfolio_id);
          const localProp = await this.db.get(
            'SELECT id FROM appfolio_properties WHERE appfolio_id = ? AND company_id = ?',
            [prop.appfolio_id, companyId]
          );

          for (const unit of units) {
            await this.db.run(`
              INSERT INTO appfolio_units 
                (company_id, property_id, appfolio_id, appfolio_property_id, name, 
                 unit_type, square_feet, bedrooms, bathrooms, rent, status, 
                 raw_data, last_synced)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            `, [
              companyId, localProp.id, unit.appfolio_id, unit.appfolio_property_id,
              unit.name, unit.unit_type, unit.square_feet, unit.bedrooms,
              unit.bathrooms, unit.rent, unit.status, unit.raw_data
            ]);
            unitsSynced++;
          }
        } catch (unitErr) {
          console.error(`AppFolio Sync: Failed to fetch units for new property ${prop.appfolio_id}:`, unitErr.message);
        }
      }

      await this.db.run('UPDATE appfolio_settings SET last_sync = CURRENT_TIMESTAMP WHERE company_id = ?', [companyId]);

      await this.db.run(`
        UPDATE sync_log 
        SET status = 'completed', records_processed = ?, completed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [newProperties.length + unitsSynced, logId]);

      return {
        success: true,
        new_properties_synced: newProperties.length,
        new_units_synced: unitsSynced
      };
    } catch (error) {
      await this.db.run(`
        UPDATE sync_log 
        SET status = 'failed', error = ?, completed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [error.message, logId]);
      throw error;
    }
  }

  /**
   * Map an AppFolio property to a local "properties" table entry
   */
  async importPropertyToLocal(companyId, appfolioPropertyId) {
    const appfolioProp = await this.db.get(
      'SELECT * FROM appfolio_properties WHERE appfolio_id = ? AND company_id = ?',
      [appfolioPropertyId, companyId]
    );
    if (!appfolioProp) {
      throw new Error(`AppFolio property ${appfolioPropertyId} not found in local cache. Sync first.`);
    }

    const existing = await this.db.get(
      'SELECT id FROM properties WHERE name = ? AND company_id = ?',
      [appfolioProp.name, companyId]
    );

    if (existing) {
      await this.db.run(`
        UPDATE properties SET address = ?, description = ?, units = ?
        WHERE id = ? AND company_id = ?
      `, [appfolioProp.address, `Synced from AppFolio: ${appfolioProp.name} (${appfolioProp.property_type})`, appfolioProp.total_units, existing.id, companyId]);
      return { id: existing.id, action: 'updated' };
    }

    const result = await this.db.run(`
      INSERT INTO properties (company_id, name, address, description, units)
      VALUES (?, ?, ?, ?, ?)
    `, [companyId, appfolioProp.name, appfolioProp.address, `Synced from AppFolio: ${appfolioProp.name}`, appfolioProp.total_units]);

    return { id: result.lastID, action: 'created' };
  }

  // ============================================================
  // Phase 2: Work Order Sync
  // ============================================================

  /**
   * Create a work order in AppFolio from a triaged maintenance request
   * Returns the created work order record (both local and remote ids)
   */
  async createWorkOrder(companyId, maintenanceRequestId, triageResult, options = {}) {
    const client = await this.getClient(companyId);
    if (!client) {
      // If AppFolio not configured, store locally as pending
      return await this._storeWorkOrderLocally(companyId, maintenanceRequestId, triageResult, null, 'pending_sync');
    }

    try {
      // Get the maintenance request details
      const req = await this.db.get(
        'SELECT maintenance_requests.*, properties.name as property_name FROM maintenance_requests JOIN properties ON properties.id = property_id WHERE maintenance_requests.id = ?',
        [maintenanceRequestId]
      );
      if (!req) throw new Error(`Maintenance request ${maintenanceRequestId} not found.`);

      // Try to find the matching AppFolio property/unit
      const appfolioProp = await this.db.get(
        'SELECT appfolio_id FROM appfolio_properties WHERE name = ? AND company_id = ?',
        [req.property_name, companyId]
      );

      // Find a matching AppFolio unit for the property
      let appfolioUnitId = null;
      if (appfolioProp) {
        const unit = await this.db.get(
          'SELECT appfolio_id FROM appfolio_units WHERE appfolio_property_id = ? AND company_id = ? LIMIT 1',
          [appfolioProp.appfolio_id, companyId]
        );
        if (unit) appfolioUnitId = unit.appfolio_id;
      }

      const workOrderData = {
        property_id: appfolioProp?.appfolio_id || options.property_id,
        unit_id: appfolioUnitId || options.unit_id || null,
        issue: req.issue,
        title: `${triageResult.category}: ${req.issue.substring(0, 80)}`,
        description: `[Prop Pulse Triage] ${triageResult.category}\n\nIssue: ${req.issue}\nTenant: ${req.tenant_name}\nPriority: ${triageResult.priority}\nEscalation: ${triageResult.escalation}\nInstructions: ${triageResult.instructions}`,
        priority: triageResult.priority,
        category: triageResult.category,
        tenant_name: req.tenant_name,
        status: triageResult.priority === 'high' ? 'urgent' : 'open',
        notes: `Auto-created by Prop Pulse Maintenance Desk. Source request: ${maintenanceRequestId}`
      };

      // Create the work order in AppFolio
      const created = await client.createWorkOrder(workOrderData);

      // Store in local DB with the AppFolio ID
      return await this._storeWorkOrderLocally(companyId, maintenanceRequestId, triageResult, created.appfolio_id, 'synced', workOrderData);
    } catch (error) {
      console.error(`AppFolio Sync: Failed to create work order for maintenance request ${maintenanceRequestId}:`, error.message);
      // Store locally as failed so it can be retried
      return await this._storeWorkOrderLocally(companyId, maintenanceRequestId, triageResult, null, 'failed', null, error.message);
    }
  }

  /**
   * Sync work order status from AppFolio to local DB
   */
  async syncWorkOrderStatus(companyId, localWorkOrderId) {
    const localWo = await this.db.get(
      'SELECT * FROM appfolio_work_orders WHERE id = ? AND company_id = ?',
      [localWorkOrderId, companyId]
    );
    if (!localWo || !localWo.appfolio_id) {
      throw new Error(`Work order ${localWorkOrderId} not found or not synced to AppFolio.`);
    }

    const client = await this.getClient(companyId);
    if (!client) {
      throw new Error('AppFolio not configured.');
    }

    const remote = await client.getWorkOrder(localWo.appfolio_id);
    
    await this.db.run(`
      UPDATE appfolio_work_orders
      SET status = ?, priority = ?, assigned_to = ?,
          actual_cost = ?, completed_date = ?, notes = ?,
          resolution = ?, synced_at = CURRENT_TIMESTAMP
      WHERE id = ? AND company_id = ?
    `, [
      remote.status, remote.priority, remote.assigned_to,
      remote.actual_cost, remote.completed_date, remote.notes,
      remote.resolution, localWorkOrderId, companyId
    ]);

    return { ...localWo, ...remote, status_update: true };
  }

  /**
   * Bulk sync all pending work orders to AppFolio
   */
  async syncPendingWorkOrders(companyId) {
    const pending = await this.db.all(
      'SELECT * FROM appfolio_work_orders WHERE company_id = ? AND status IN ("pending_sync", "failed")',
      [companyId]
    );

    const results = [];
    for (const wo of pending) {
      try {
        // Extract triage-like data from the stored record
        const triageData = {
          priority: wo.priority,
          category: wo.category,
          escalation: wo.escalation || '',
          instructions: wo.instructions || ''
        };
        const result = await this.createWorkOrder(companyId, wo.maintenance_request_id, triageData);
        results.push({ id: wo.id, status: 'synced', appfolio_id: result.appfolio_id });
      } catch (err) {
        results.push({ id: wo.id, status: 'failed', error: err.message });
      }
    }

    return { attempted: pending.length, results };
  }

  // --- Private Work Order Helpers ---

  async _storeWorkOrderLocally(companyId, maintenanceRequestId, triageResult, appfolioId, syncStatus, workOrderData, errorMessage) {
    const now = new Date().toISOString();

    const result = await this.db.run(`
      INSERT INTO appfolio_work_orders 
        (company_id, maintenance_request_id, appfolio_id, title, description, 
         priority, category, status, source, requested_by, requested_date,
         notes, synced_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      companyId,
      maintenanceRequestId,
      appfolioId || null,
      workOrderData?.title || triageResult?.category || 'Maintenance Request',
      workOrderData?.description || triageResult?.instructions || '',
      triageResult?.priority || 'normal',
      triageResult?.category || 'Routine',
      syncStatus === 'synced' ? 'open' : syncStatus,
      'Prop Pulse',
      workOrderData?.tenant_name || 'Tenant',
      now.split('T')[0],
      errorMessage ? `Error: ${errorMessage}` : (workOrderData?.notes || ''),
      now
    ]);

    return {
      id: result.lastID,
      maintenance_request_id: maintenanceRequestId,
      appfolio_id: appfolioId,
      sync_status: syncStatus
    };
  }

  // ============================================================
  // Tenant Verification
  // ============================================================

  /**
   * Verify a tenant exists in AppFolio for a given property
   * Delegates to AppFolioService.verifyTenant
   */
  async verifyTenant(companyId, email, propertyId) {
    const client = await this.getClient(companyId);
    if (!client) {
      return { verified: false, reason: 'AppFolio not configured. Please add API credentials.' };
    }
    return await client.verifyTenant(email, propertyId);
  }

  // --- Private helpers ---

  async _startSyncLog(companyId) {
    const result = await this.db.run(`
      INSERT INTO sync_log (company_id, integration_name, status, started_at)
      VALUES (?, 'AppFolio', 'in_progress', CURRENT_TIMESTAMP)
    `, [companyId]);
    return result.lastID;
  }
}

module.exports = AppFolioSyncService;