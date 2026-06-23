const pool = require('../config/database');

// Public: Get all active products
exports.getProducts = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM products WHERE is_active = true ORDER BY id');
    res.json({ success: true, products: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Admin: Get all products
exports.getAllProducts = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM products ORDER BY id');
    res.json({ success: true, products: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Admin: Create product
exports.createProduct = async (req, res) => {
  const { name, size, price, description, stock, isFeatured } = req.body;
  if (!name || !size || !price) return res.status(400).json({ success: false, message: 'Name, size, price required.' });
  try {
    const result = await pool.query(
      `INSERT INTO products (name, size, price, description, stock, is_featured) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [name, size, price, description || '', stock || 100, isFeatured || false]
    );
    res.status(201).json({ success: true, product: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Admin: Update product
exports.updateProduct = async (req, res) => {
  const { name, size, price, description, stock, isActive, isFeatured } = req.body;
  try {
    const result = await pool.query(
      `UPDATE products SET name=COALESCE($1,name), size=COALESCE($2,size), price=COALESCE($3,price),
        description=COALESCE($4,description), stock=COALESCE($5,stock),
        is_active=COALESCE($6,is_active), is_featured=COALESCE($7,is_featured)
       WHERE id = $8 RETURNING *`,
      [name, size, price, description, stock, isActive, isFeatured, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, product: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Admin: Delete product
exports.deleteProduct = async (req, res) => {
  try {
    await pool.query('UPDATE products SET is_active = false WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'Product deactivated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
