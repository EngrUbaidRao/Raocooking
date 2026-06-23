const pool = require('../config/database');

// Public: Submit contact message
exports.submitContact = async (req, res) => {
  const { name, phone, subject, message } = req.body;
  if (!name || !phone || !message) return res.status(400).json({ success: false, message: 'Name, phone, message required.' });
  try {
    await pool.query(
      `INSERT INTO contact_messages (name, phone, subject, message) VALUES ($1,$2,$3,$4)`,
      [name, phone, subject || 'General', message]
    );
    res.json({ success: true, message: 'Message received! We will contact you soon.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Public: Validate coupon
exports.validateCoupon = async (req, res) => {
  const { code } = req.body;
  try {
    const result = await pool.query(
      'SELECT code, discount_percent FROM coupons WHERE code = $1 AND is_active = true AND usage_count < max_usage',
      [code?.toUpperCase()]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, message: 'Invalid or expired coupon.' });
    res.json({ success: true, discount: result.rows[0].discount_percent, code: result.rows[0].code });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Admin: Get all messages
exports.getMessages = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM contact_messages ORDER BY created_at DESC');
    res.json({ success: true, messages: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Admin: Mark message read
exports.markRead = async (req, res) => {
  try {
    await pool.query('UPDATE contact_messages SET is_read = true WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Admin: Get all coupons
exports.getCoupons = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM coupons ORDER BY created_at DESC');
    res.json({ success: true, coupons: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Admin: Create coupon
exports.createCoupon = async (req, res) => {
  const { code, discountPercent, maxUsage } = req.body;
  if (!code || !discountPercent) return res.status(400).json({ success: false, message: 'Code and discount required.' });
  try {
    const result = await pool.query(
      `INSERT INTO coupons (code, discount_percent, max_usage) VALUES ($1,$2,$3) RETURNING *`,
      [code.toUpperCase(), discountPercent, maxUsage || 100]
    );
    res.status(201).json({ success: true, coupon: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ success: false, message: 'Coupon code already exists.' });
    res.status(500).json({ success: false, message: err.message });
  }
};

// Admin: Toggle coupon active/inactive
exports.toggleCoupon = async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE coupons SET is_active = NOT is_active WHERE id = $1 RETURNING is_active',
      [req.params.id]
    );
    res.json({ success: true, isActive: result.rows[0].is_active });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
