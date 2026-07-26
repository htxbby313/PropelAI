/**
 * AppFolioService
 * REST API client for AppFolio Property Manager API
 * Phase 1: Properties and Units sync
 * Phase 2: Work Orders (create, list, update, get)
 * 
 * AppFolio API docs: https://developer.appfolio.com/
 * Base URL: https://{subdomain}.appfolio.com/api/v2/
 * Auth: API Key via header
 */

const axios = require('axios');

class AppFolioService {
  constructor(subdomain, apiKey) {
    this.subdomain = subdomain;
    this.apiKey = apiKey;
    this.baseURL = `https://${subdomain}.appfolio.com/api/v2`;
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Appfolio-Api-Key': this.apiKey,
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });
  }

  /**
   * Fetch all properties from AppFolio
   * GET /properties
   */
  async fetchProperties() {
    try {
      const response = await this.client.get('/properties', {
        params: {
          per_page: 100 // Max per page
        }
      });
      return this._normalizeProperties(response.data);
    } catch (error) {
      console.error('AppFolio API Error (fetchProperties):', error.response?.data || error.message);
      throw new Error(`Failed to fetch properties: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * Fetch all units for a specific AppFolio property
   * GET /properties/{propertyId}/units
   */
  async fetchUnits(appfolioPropertyId) {
    try {
      const response = await this.client.get(`/properties/${appfolioPropertyId}/units`, {
        params: {
          per_page: 200
        }
      });
      return this._normalizeUnits(response.data, appfolioPropertyId);
    } catch (error) {
      console.error(`AppFolio API Error (fetchUnits for ${appfolioPropertyId}):`, error.response?.data || error.message);
      throw new Error(`Failed to fetch units for property ${appfolioPropertyId}: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * Fetch a single property by AppFolio ID
   * GET /properties/{id}
   */
  async fetchProperty(appfolioPropertyId) {
    try {
      const response = await this.client.get(`/properties/${appfolioPropertyId}`);
      return this._normalizeProperty(response.data);
    } catch (error) {
      console.error(`AppFolio API Error (fetchProperty ${appfolioPropertyId}):`, error.response?.data || error.message);
      throw new Error(`Failed to fetch property ${appfolioPropertyId}: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * Verify API credentials work by fetching first page of properties
   */
  async verifyConnection() {
    try {
      const response = await this.client.get('/properties', {
        params: { per_page: 1 }
      });
      return {
        connected: true,
        property_count: response.data?.total_count || response.data?.length || 0
      };
    } catch (error) {
      return {
        connected: false,
        error: error.response?.data?.message || error.message
      };
    }
  }

  // ============================================================
  // Phase 2: Work Orders
  // ============================================================

  /**
   * Create a work order in AppFolio
   * POST /work_orders
   */
  async createWorkOrder(data) {
    try {
      const payload = {
        work_order: {
          property_id: data.property_id,
          unit_id: data.unit_id || null,
          title: data.title || data.issue,
          description: data.description || data.issue,
          priority: this._mapPriority(data.priority),
          category: data.category || 'Maintenance',
          source: data.source || 'Prop Pulse',
          requested_by: data.tenant_name || data.requested_by || 'Tenant',
          requested_date: new Date().toISOString().split('T')[0],
          status: data.status || 'open',
          assigned_to: data.assigned_to || null,
          vendor_id: data.vendor_id || null,
          estimated_cost: data.estimated_cost || null,
          notes: data.notes || null
        }
      };

      // Remove null fields
      Object.keys(payload.work_order).forEach(key => {
        if (payload.work_order[key] === null) delete payload.work_order[key];
      });

      const response = await this.client.post('/work_orders', payload);
      return this._normalizeWorkOrder(response.data);
    } catch (error) {
      console.error('AppFolio API Error (createWorkOrder):', error.response?.data || error.message);
      throw new Error(`Failed to create work order: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * Fetch work orders from AppFolio
   * GET /work_orders
   */
  async fetchWorkOrders(params = {}) {
    try {
      const response = await this.client.get('/work_orders', {
        params: {
          per_page: params.per_page || 50,
          status: params.status || null,
          property_id: params.property_id || null,
          ...params
        }
      });
      return this._normalizeWorkOrders(response.data);
    } catch (error) {
      console.error('AppFolio API Error (fetchWorkOrders):', error.response?.data || error.message);
      throw new Error(`Failed to fetch work orders: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * Get a single work order by ID
   * GET /work_orders/{id}
   */
  async getWorkOrder(workOrderId) {
    try {
      const response = await this.client.get(`/work_orders/${workOrderId}`);
      return this._normalizeWorkOrder(response.data);
    } catch (error) {
      console.error(`AppFolio API Error (getWorkOrder ${workOrderId}):`, error.response?.data || error.message);
      throw new Error(`Failed to get work order ${workOrderId}: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * Update a work order in AppFolio
   * PUT /work_orders/{id}
   */
  async updateWorkOrder(workOrderId, data) {
    try {
      const payload = {
        work_order: {
          status: data.status || null,
          priority: data.priority ? this._mapPriority(data.priority) : null,
          assigned_to: data.assigned_to || null,
          vendor_id: data.vendor_id || null,
          estimated_cost: data.estimated_cost || null,
          actual_cost: data.actual_cost || null,
          completed_date: data.completed_date || null,
          notes: data.notes || null,
          resolution: data.resolution || null
        }
      };

      // Remove null fields
      Object.keys(payload.work_order).forEach(key => {
        if (payload.work_order[key] === null) delete payload.work_order[key];
      });

      const response = await this.client.put(`/work_orders/${workOrderId}`, payload);
      return this._normalizeWorkOrder(response.data);
    } catch (error) {
      console.error(`AppFolio API Error (updateWorkOrder ${workOrderId}):`, error.response?.data || error.message);
      throw new Error(`Failed to update work order ${workOrderId}: ${error.response?.data?.message || error.message}`);
    }
  }

  /**
   * Verify that a tenant exists in a given property in AppFolio
   * GET /properties/{propertyId}/tenants?email={email}
   * Returns the tenant record if found, null otherwise
   */
  async verifyTenant(email, propertyId) {
    try {
      if (!email) throw new Error('Email is required for tenant verification.');
      
      // AppFolio may return tenants under a property
      const response = await this.client.get(`/properties/${propertyId}/tenants`, {
        params: {
          email: email,
          per_page: 10
        }
      });

      const tenants = Array.isArray(response.data) 
        ? response.data 
        : (response.data.tenants || []);

      // Find exact email match
      const match = tenants.find(t => {
        const tEmail = (t.email || t.email_address || '').toLowerCase();
        return tEmail === email.toLowerCase();
      });

      if (match) {
        return {
          verified: true,
          tenant: {
            appfolio_id: match.id || match.tenant_id,
            name: match.name || match.tenant_name || '',
            email: match.email || match.email_address || '',
            phone: match.phone || match.phone_number || '',
            unit_id: match.unit_id || null,
            status: match.status || match.tenant_status || 'active'
          }
        };
      }

      // If no exact email match, try searching more broadly
      const broadMatch = tenants.find(t => {
        const tEmail = (t.email || t.email_address || '').toLowerCase();
        return tEmail.includes(email.toLowerCase().split('@')[0]);
      });

      return {
        verified: false,
        reason: 'No tenant found with this email in the specified property.',
        suggestion: broadMatch ? 
          `Did you mean ${broadMatch.email || broadMatch.email_address}?` : 
          'Verify the email or check if the tenant is linked to a different property.',
        possible_matches: tenants.length > 0 ? tenants.slice(0, 3).map(t => ({
          name: t.name || t.tenant_name || '',
          email: t.email || t.email_address || ''
        })) : []
      };
    } catch (error) {
      if (error.response?.status === 404) {
        return {
          verified: false,
          reason: 'Property not found or tenant endpoint not available.',
          error: error.message
        };
      }
      console.error('AppFolio API Error (verifyTenant):', error.response?.data || error.message);
      throw new Error(`Failed to verify tenant: ${error.response?.data?.message || error.message}`);
    }
  }

  // --- Normalization helpers ---

  _normalizeProperties(responseData) {
    // AppFolio returns { properties: [...], total_count: N } or array
    const properties = Array.isArray(responseData) 
      ? responseData 
      : (responseData.properties || []);
    
    return properties.map(p => this._normalizeProperty(p));
  }

  _normalizeProperty(p) {
    return {
      appfolio_id: p.id || p.appfolio_id,
      name: p.name || p.property_name,
      reference: p.reference || p.property_reference || '',
      property_type: p.property_type || p.type || 'Unknown',
      address: this._formatAddress(p),
      city: p.city || p.address?.city || '',
      state: p.state || p.address?.state || '',
      zip: p.zip || p.address?.zip || p.address?.postal_code || '',
      total_units: p.total_units || p.units_count || p.number_of_units || 0,
      raw_data: JSON.stringify(p)
    };
  }

  _normalizeUnits(responseData, appfolioPropertyId) {
    // AppFolio returns { units: [...], total_count: N } or array
    const units = Array.isArray(responseData) 
      ? responseData 
      : (responseData.units || []);
    
    return units.map(u => this._normalizeUnit(u, appfolioPropertyId));
  }

  _normalizeUnit(u, propertyId) {
    return {
      appfolio_id: u.id || u.unit_id,
      appfolio_property_id: propertyId,
      name: u.name || u.unit_name || u.unit_number || 'Unknown',
      unit_type: u.unit_type || u.type || 'Apartment',
      square_feet: u.square_feet || u.sqft || u.square_footage || 0,
      bedrooms: u.bedrooms || u.bedroom_count || 0,
      bathrooms: u.bathrooms || u.bathroom_count || 0,
      rent: u.rent || u.current_rent || u.market_rent || 0,
      status: u.status || u.unit_status || 'vacant',
      raw_data: JSON.stringify(u)
    };
  }

  _formatAddress(p) {
    const parts = [];
    if (p.address_line_1 || p.address?.line1) parts.push(p.address_line_1 || p.address.line1);
    if (p.address_line_2 || p.address?.line2) parts.push(p.address_line_2 || p.address.line2);
    if (p.street || p.address?.street) parts.push(p.street || p.address.street);
    return parts.join(', ') || `${p.city || ''}, ${p.state || ''}`.trim() || 'N/A';
  }

  // --- Work Order Normalization Helpers ---

  _normalizeWorkOrders(responseData) {
    const workOrders = Array.isArray(responseData)
      ? responseData
      : (responseData.work_orders || []);
    return workOrders.map(wo => this._normalizeWorkOrder(wo));
  }

  _normalizeWorkOrder(wo) {
    return {
      appfolio_id: wo.id || wo.work_order_id,
      property_id: wo.property_id || wo.wo_property_id,
      unit_id: wo.unit_id || null,
      title: wo.title || wo.wo_title || '',
      description: wo.description || wo.wo_description || '',
      priority: this._reverseMapPriority(wo.priority),
      category: wo.category || wo.wo_category || 'Maintenance',
      status: wo.status || wo.wo_status || 'open',
      source: wo.source || 'Prop Pulse',
      requested_by: wo.requested_by || wo.tenant_name || '',
      requested_date: wo.requested_date || null,
      assigned_to: wo.assigned_to || null,
      vendor_id: wo.vendor_id || null,
      estimated_cost: wo.estimated_cost || wo.estimated_amount || null,
      actual_cost: wo.actual_cost || wo.actual_amount || null,
      completed_date: wo.completed_date || null,
      notes: wo.notes || wo.wo_notes || '',
      resolution: wo.resolution || null,
      created_date: wo.created_at || wo.created_date || null,
      raw_data: JSON.stringify(wo)
    };
  }

  _mapPriority(priority) {
    const map = {
      'high': 'Emergency',
      'urgent': 'High',
      'normal': 'Normal',
      'low': 'Low'
    };
    return map[priority?.toLowerCase()] || 'Normal';
  }

  _reverseMapPriority(appfolioPriority) {
    const map = {
      'Emergency': 'high',
      'High': 'high',
      'Normal': 'normal',
      'Low': 'low',
      'Critical': 'high'
    };
    if (!appfolioPriority) return 'normal';
    return map[appfolioPriority] || 'normal';
  }
}

module.exports = AppFolioService;