require('dotenv').config();
const pool = require('./database');
const bcrypt = require('bcryptjs');

async function setupDatabase() {
  const client = await pool.connect();
  try {
    console.log('🔧 Setting up database...');

    // ── USERS TABLE ──
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) UNIQUE,
        phone VARCHAR(20) NOT NULL,
        password VARCHAR(255),
        role VARCHAR(20) DEFAULT 'customer' CHECK (role IN ('admin', 'manager', 'customer')),
        status VARCHAR(20) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // ── PRODUCTS TABLE ──
    await client.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        size VARCHAR(50) NOT NULL,
        price INTEGER NOT NULL,
        description TEXT,
        stock INTEGER DEFAULT 100,
        is_active BOOLEAN DEFAULT true,
        is_featured BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // ── ORDERS TABLE ──
    await client.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        order_id VARCHAR(20) UNIQUE NOT NULL,
        customer_name VARCHAR(100) NOT NULL,
        customer_phone VARCHAR(20) NOT NULL,
        delivery_address TEXT NOT NULL,
        city VARCHAR(50) NOT NULL,
        special_notes TEXT,
        payment_method VARCHAR(30) DEFAULT 'cod',
        payment_status VARCHAR(30) DEFAULT 'pending',
        order_status VARCHAR(30) DEFAULT 'pending',
        subtotal INTEGER NOT NULL,
        discount INTEGER DEFAULT 0,
        total INTEGER NOT NULL,
        coupon_used VARCHAR(30),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // ── ORDER ITEMS TABLE ──
    await client.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id VARCHAR(20) REFERENCES orders(order_id),
        product_id INTEGER REFERENCES products(id),
        product_name VARCHAR(200),
        product_size VARCHAR(50),
        price INTEGER,
        quantity INTEGER,
        subtotal INTEGER
      );
    `);

    // ── COUPONS TABLE ──
    await client.query(`
      CREATE TABLE IF NOT EXISTS coupons (
        id SERIAL PRIMARY KEY,
        code VARCHAR(30) UNIQUE NOT NULL,
        discount_percent INTEGER NOT NULL,
        is_active BOOLEAN DEFAULT true,
        usage_count INTEGER DEFAULT 0,
        max_usage INTEGER DEFAULT 100,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // ── CONTACT MESSAGES TABLE ──
    await client.query(`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        subject VARCHAR(100),
        message TEXT NOT NULL,
        is_read BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // ── AUDIT LOGS TABLE ──
    await client.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id SERIAL PRIMARY KEY,
        action VARCHAR(100),
        entity VARCHAR(50),
        entity_id VARCHAR(50),
        performed_by VARCHAR(100),
        details TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    console.log('✅ All tables created');

    // ── SEED ADMIN USER ──
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@raocooking.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123456';
    const existing = await client.query('SELECT id FROM users WHERE email = $1', [adminEmail]);

    if (existing.rows.length === 0) {
      const hashed = await bcrypt.hash(adminPassword, 12);
      await client.query(
        `INSERT INTO users (name, email, phone, password, role) VALUES ($1, $2, $3, $4, 'admin')`,
        ['Ubaid Rao', adminEmail, '03184904272', hashed]
      );
      console.log(`✅ Admin created → ${adminEmail} / ${adminPassword}`);
    } else {
      console.log('ℹ️  Admin already exists');
    }

    // ── SEED PRODUCTS ──
    const prodCount = await client.query('SELECT COUNT(*) FROM products');
    if (parseInt(prodCount.rows[0].count) === 0) {
      const products = [
        ['Rao Cooking Mustard Oil', '500ml', 450, 'Pure cold-pressed 500ml pack — perfect for individuals and small families.', 150, false],
        ['Rao Cooking Mustard Oil', '1 KG',  800, 'Our best-selling family pack. 100% organic cold-pressed mustard oil.',    200, true],
        ['Rao Cooking Mustard Oil', '3 KG',  2200,'Bulk pack ideal for large families and restaurant use.',                   100, false],
        ['Rao Cooking Mustard Oil', '5 KG',  3300,'Wholesale pack for businesses. Maximum savings per litre.',                80, false],
      ];
      for (const [name, size, price, desc, stock, featured] of products) {
        await client.query(
          `INSERT INTO products (name, size, price, description, stock, is_featured) VALUES ($1,$2,$3,$4,$5,$6)`,
          [name, size, price, desc, stock, featured]
        );
      }
      console.log('✅ Products seeded (4 products)');
    }

    // ── SEED COUPONS ──
    const couponCount = await client.query('SELECT COUNT(*) FROM coupons');
    if (parseInt(couponCount.rows[0].count) === 0) {
      const coupons = [['RAO10', 10], ['ORGANIC15', 15], ['WELCOME20', 20]];
      for (const [code, pct] of coupons) {
        await client.query(
          `INSERT INTO coupons (code, discount_percent) VALUES ($1, $2)`,
          [code, pct]
        );
      }
      console.log('✅ Coupons seeded (RAO10, ORGANIC15, WELCOME20)');
    }

    console.log('\n🎉 Database setup complete!');
    console.log('▶  Run: npm start');

  } catch (err) {
    console.error('❌ Setup error:', err.message);
  } finally {
    client.release();
    process.exit(0);
  }
}

setupDatabase();
