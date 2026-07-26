/**
 * EmailService
 * Nodemailer-based outbound email sender.
 * Reads SMTP config from email_settings table.
 * Logs all sends to email_log table for delivery tracking.
 */

class EmailService {
  constructor(db) {
    this.db = db;
  }

  /**
   * Get SMTP transport configured from DB settings or defaults
   */
  async getTransport(companyId = 1) {
    // Lazily require nodemailer so the module can load without it
    let nodemailer;
    try {
      nodemailer = require('nodemailer');
    } catch (e) {
      return {
        transporter: null,
        from_name: 'Prop Pulse',
        from_email: 'noreply@propelai.com',
        isDev: true,
        nodemailerMissing: true
      };
    }

    const settings = await this.db.get(
      'SELECT * FROM email_settings WHERE company_id = ?',
      [companyId]
    );

    const config = settings || {
      host: 'smtp.ethereal.email',
      port: 587,
      secure: 0,
      user: null,
      pass: null,
      from_name: 'Prop Pulse',
      from_email: 'noreply@propelai.com'
    };

    // If no real SMTP credentials, use Ethereal for dev/test
    if (!config.user || !config.pass) {
      let testAccount;
      try {
        testAccount = await nodemailer.createTestAccount();
      } catch (e) {
        return {
          transporter: null,
          from_name: config.from_name || 'Prop Pulse',
          from_email: config.from_email || 'noreply@propelai.com',
          isDev: true,
          nodemailerMissing: false,
          etherealError: e.message
        };
      }
      return {
        transporter: nodemailer.createTransport({
          host: 'smtp.ethereal.email',
          port: 587,
          secure: false,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass
          }
        }),
        from_name: config.from_name || 'Prop Pulse',
        from_email: config.from_email || 'noreply@propelai.com',
        isDev: true,
        testAccount,
        _nodemailer: nodemailer
      };
    }

    return {
      transporter: nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure === 1,
        auth: {
          user: config.user,
          pass: config.pass
        }
      }),
      from_name: config.from_name || 'Prop Pulse',
      from_email: config.from_email || 'noreply@propelai.com',
      isDev: false,
      _nodemailer: nodemailer
    };
  }

  /**
   * Send a single email
   * @param {string} to - Recipient email
   * @param {string} subject - Email subject
   * @param {string} body - Email body (plain text)
   * @param {object} options - { companyId, batchId, html }
   * @returns {object} { success, messageId, previewUrl, logId }
   */
  async send(to, subject, body, options = {}) {
    const companyId = options.companyId || 1;
    const batchId = options.batchId || null;

    // Log the email as pending first
    const logResult = await this.db.run(
      'INSERT INTO email_log (company_id, to_address, subject, body, status, batch_id) VALUES (?, ?, ?, ?, ?, ?)',
      [companyId, to, subject, body, 'pending', batchId]
    );
    const logId = logResult.lastID;

    try {
      const transport = await this.getTransport(companyId);

      // Handle missing nodemailer — log as sent for now
      if (transport.nodemailerMissing) {
        console.warn('EmailService: nodemailer not installed. Logging email without sending.');
        await this.db.run(
          'UPDATE email_log SET status = ?, error = ?, sent_at = CURRENT_TIMESTAMP WHERE id = ?',
          ['logged', 'nodemailer not installed. Run: npm install nodemailer', logId]
        );
        return {
          success: true,
          logged: true,
          logId,
          note: 'Email logged but not sent. Install nodemailer to enable sending.'
        };
      }

      const { transporter, from_name, from_email, isDev, testAccount, _nodemailer } = transport;

      const mailOptions = {
        from: `"${from_name}" <${from_email}>`,
        to,
        subject,
        text: body
      };

      // If HTML body is provided, use it
      if (options.html) {
        mailOptions.html = options.html;
      }

      const info = await transporter.sendMail(mailOptions);

      // Update log with success
      await this.db.run(
        'UPDATE email_log SET status = ?, sent_at = CURRENT_TIMESTAMP WHERE id = ?',
        ['sent', logId]
      );

      const result = {
        success: true,
        messageId: info.messageId,
        logId
      };

      // For dev/test via Ethereal, provide preview URL
      if (isDev && testAccount && _nodemailer) {
        result.previewUrl = _nodemailer.getTestMessageUrl(info);
        result.devMode = true;
      }

      return result;
    } catch (error) {
      console.error('EmailService: send failed:', error.message);

      // Update log with failure
      await this.db.run(
        'UPDATE email_log SET status = ?, error = ? WHERE id = ?',
        ['failed', error.message, logId]
      );

      return {
        success: false,
        error: error.message,
        logId
      };
    }
  }

  /**
   * Send a batch of personalized emails
   * @param {Array} emails - Array of { to, subject, body }
   * @param {object} options - { companyId }
   * @returns {object} { total, sent, failed, results }
   */
  async sendBatch(emails, options = {}) {
    const companyId = options.companyId || 1;
    const batchId = `batch_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    const results = [];
    let sent = 0;
    let failed = 0;

    for (const email of emails) {
      if (!email.to || !email.subject || !email.body) {
        results.push({
          to: email.to || 'missing',
          success: false,
          error: 'Missing required fields (to, subject, body)'
        });
        failed++;
        continue;
      }

      const result = await this.send(email.to, email.subject, email.body, {
        companyId,
        batchId,
        html: email.html
      });

      if (result.success) {
        sent++;
      } else {
        failed++;
      }

      results.push({
        to: email.to,
        subject: email.subject,
        success: result.success,
        messageId: result.messageId,
        previewUrl: result.previewUrl,
        error: result.error
      });
    }

    return {
      batchId,
      total: emails.length,
      sent,
      failed,
      results
    };
  }

  /**
   * Get email logs with optional filtering
   */
  async getLogs(companyId = 1, filters = {}) {
    let query = 'SELECT * FROM email_log WHERE company_id = ?';
    const params = [companyId];

    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }
    if (filters.batch_id) {
      query += ' AND batch_id = ?';
      params.push(filters.batch_id);
    }
    if (filters.to) {
      query += ' AND to_address LIKE ?';
      params.push(`%${filters.to}%`);
    }

    query += ' ORDER BY created_at DESC';
    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
    }

    return await this.db.all(query, params);
  }

  /**
   * Save/update SMTP settings for a company
   */
  async saveSettings(companyId, settings) {
    const existing = await this.db.get(
      'SELECT id FROM email_settings WHERE company_id = ?',
      [companyId]
    );

    if (existing) {
      await this.db.run(`
        UPDATE email_settings SET host = ?, port = ?, secure = ?, user = ?, pass = ?, from_name = ?, from_email = ?
        WHERE company_id = ?
      `, [
        settings.host || 'smtp.gmail.com',
        settings.port || 587,
        settings.secure ? 1 : 0,
        settings.user || '',
        settings.pass || '',
        settings.from_name || 'Prop Pulse',
        settings.from_email || 'noreply@propelai.com',
        companyId
      ]);
    } else {
      await this.db.run(`
        INSERT INTO email_settings (company_id, host, port, secure, user, pass, from_name, from_email)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        companyId,
        settings.host || 'smtp.gmail.com',
        settings.port || 587,
        settings.secure ? 1 : 0,
        settings.user || '',
        settings.pass || '',
        settings.from_name || 'Prop Pulse',
        settings.from_email || 'noreply@propelai.com'
      ]);
    }

    return { success: true, message: 'Email settings saved.' };
  }

  /**
   * Get email sending stats
   */
  async getStats(companyId = 1) {
    const total = await this.db.get('SELECT COUNT(*) as count FROM email_log WHERE company_id = ?', [companyId]);
    const sent = await this.db.get('SELECT COUNT(*) as count FROM email_log WHERE company_id = ? AND status = ?', [companyId, 'sent']);
    const failed = await this.db.get('SELECT COUNT(*) as count FROM email_log WHERE company_id = ? AND status = ?', [companyId, 'failed']);
    const pending = await this.db.get('SELECT COUNT(*) as count FROM email_log WHERE company_id = ? AND status = ?', [companyId, 'pending']);

    return {
      total: total.count,
      sent: sent.count,
      failed: failed.count,
      pending: pending.count,
      delivery_rate: total.count > 0 ? ((sent.count / total.count) * 100).toFixed(1) + '%' : '0%'
    };
  }
}

module.exports = EmailService;