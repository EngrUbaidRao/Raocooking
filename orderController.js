const pool = require('../config/database');

// Generate order ID
const genOrderId = () => 'RC' + Date.now().toString().slice(-8);

// ── PUBLIC: Place Order (no login required) ──
exports.placeOrder = async (req, res) => {
  const { customerName, customerPhone, deliveryAddress, city, specialNotes, paymentMethod, items, couponUsed } = req.body;

  if (!customerName || !customerPhone || !deliveryAddress || !city || !items?.length)
    return res.status(400).json({ success: false, message: 'Missing required fields.' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Validate coupon
    let discountPct = 0;
    if (couponUsed) {
      const coupon = await client.query(
        'SELECT * FROM coupons WHERE code = $1 AND is_active = true AND usage_count < max_usage',
        [couponUsed.toUpperCase()]
      );
      if (coupon.rows[0]) discountPct = coupon.rows[0].discount_percent;
    }

    // Calculate totals
    let subtotal = 0;
    const enrichedItems = [];
    for (const item of items) {
      const prod = await client.query('SELECT * FROM products WHERE id = $1 AND is_active = true', [item.productId]);
      if (!prod.rows[0]) throw new Error(`Product ${item.productId} not found`);
      const p = prod.rows[0];
      const itemTotal = p.price * item.quantity;
      subtotal += itemTotal;
      enrichedItems.push({ ...p, quantity: item.quantity, itemTotal });
    }

    const discount = Math.round(subtotal * discountPct / 100);
    const total = subtotal - discount;
    const orderId = genOrderId();

    // Insert order
    await client.query(
      `INSERT INTO orders (order_id, customer_name, customer_phone, delivery_address, city, special_notes,
        payment_method, subtotal, discount, total, coupon_used)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [orderId, customerName, customerPhone, deliveryAddress, city, specialNotes || null,
       paymentMethod || 'cod', subtotal, discount, total, couponUsed?.toUpperCase() || null]
    );

    // Insert order items
    for (const item of enrichedItems) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, product_size, price, quantity, subtotal)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [orderId, item.id, item.name, item.size, item.price, item.quantity, item.itemTotal]
      );
      // Reduce stock
      await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [item.quantity, item.id]);
    }

    // Update coupon usage
    if (couponUsed && discountPct > 0) {
      await client.query('UPDATE coupons SET usage_count = usage_count + 1 WHERE code = $1', [couponUsed.toUpperCase()]);
    }

    await client.query('COMMIT');
    res.status(201).json({ success: true, orderId, total, message: 'Order placed successfully!' });

  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ success: false, message: err.message });
  } finally {
    client.release();
  }
};

// ── ADMIN: Get all orders ──
exports.getAllOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    let query = 'SELECT * FROM orders';
    const params = [];
    if (status) { query += ' WHERE order_status = $1'; params.push(status); }
    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const orders = await pool.query(query, params);
    const total = await pool.query('SELECT COUNT(*) FROM orders' + (status ? ' WHERE order_status = $1' : ''), status ? [status] : []);
    res.json({ success: true, orders: orders.rows, total: parseInt(total.rows[0].count), page: parseInt(page) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── ADMIN: Get single order with items ──
exports.getOrder = async (req, res) => {
  try {
    const order = await pool.query('SELECT * FROM orders WHERE order_id = $1', [req.params.id]);
    if (!order.rows[0]) return res.status(404).json({ success: false, message: 'Order not found' });
    const items = await pool.query('SELECT * FROM order_items WHERE order_id = $1', [req.params.id]);
    res.json({ success: true, order: order.rows[0], items: items.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── ADMIN: Update order status ──
exports.updateOrderStatus = async (req, res) => {
  const { orderStatus, paymentStatus } = req.body;
  try {
    await pool.query(
      `UPDATE orders SET order_status = COALESCE($1, order_status),
        payment_status = COALESCE($2, payment_status), updated_at = NOW()
       WHERE order_id = $3`,
      [orderStatus, paymentStatus, req.params.id]
    );
    // Log
    await pool.query(
      `INSERT INTO audit_logs (action, entity, entity_id, performed_by, details)
       VALUES ('UPDATE_ORDER', 'orders', $1, $2, $3)`,
      [req.params.id, req.user.email, JSON.stringify({ orderStatus, paymentStatus })]
    );
    res.json({ success: true, message: 'Order updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── ADMIN: Dashboard stats ──
exports.getStats = async (req, res) => {
  try {
    const [orders, revenue, pending, products, customers] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM orders'),
      pool.query("SELECT COALESCE(SUM(total),0) as total FROM orders WHERE order_status != 'cancelled'"),
      pool.query("SELECT COUNT(*) FROM orders WHERE order_status = 'pending'"),
      pool.query('SELECT COUNT(*) FROM products WHERE is_active = true'),
      pool.query('SELECT COUNT(DISTINCT customer_phone) FROM orders'),
    ]);
    const recent = await pool.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 8');
    res.json({
      success: true,
      stats: {
        totalOrders: parseInt(orders.rows[0].count),
        totalRevenue: parseInt(revenue.rows[0].total),
        pendingOrders: parseInt(pending.rows[0].count),
        totalProducts: parseInt(products.rows[0].count),
        totalCustomers: parseInt(customers.rows[0].count),
      },
      recentOrders: recent.rows
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
