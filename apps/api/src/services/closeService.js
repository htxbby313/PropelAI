const axios = require('axios');

class CloseService {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseURL = 'https://api.close.com/api/v1';
    this.client = axios.create({
      baseURL: this.baseURL,
      auth: {
        username: this.apiKey,
        password: ''
      }
    });
  }

  async createLead(data) {
    try {
      const response = await this.client.post('/lead/', data);
      return response.data;
    } catch (error) {
      console.error('Close API Error (createLead):', error.response?.data || error.message);
      throw error;
    }
  }

  async updateLead(leadId, data) {
    try {
      const response = await this.client.put(`/lead/${leadId}/`, data);
      return response.data;
    } catch (error) {
      console.error('Close API Error (updateLead):', error.response?.data || error.message);
      throw error;
    }
  }

  async createContact(data) {
    try {
      const response = await this.client.post('/contact/', data);
      return response.data;
    } catch (error) {
      console.error('Close API Error (createContact):', error.response?.data || error.message);
      throw error;
    }
  }

  async createActivityCall(data) {
    try {
      const response = await this.client.post('/activity/call/', data);
      return response.data;
    } catch (error) {
      console.error('Close API Error (createActivityCall):', error.response?.data || error.message);
      throw error;
    }
  }

  async createActivityTask(data) {
    try {
      const response = await this.client.post('/activity/task/', data);
      return response.data;
    } catch (error) {
      console.error('Close API Error (createActivityTask):', error.response?.data || error.message);
      throw error;
    }
  }

  async findLeadByEmail(email) {
    try {
      const response = await this.client.get('/lead/', {
        params: {
          query: `email:"${email}"`
        }
      });
      return response.data.data[0] || null;
    } catch (error) {
      console.error('Close API Error (findLeadByEmail):', error.response?.data || error.message);
      throw error;
    }
  }
}

module.exports = CloseService;
