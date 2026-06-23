const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');

const auth    = require('../controllers/authController');
const orders  = require('../controllers/orderController');
const products= require('../controllers/productController');
const misc    = require('../controllers/miscController');

// ── AUTH ──
router.post('/auth/login', auth.login);
router.get ('/auth/me',    protect, auth.me);

// ── PRODUCTS (public) ──
router.get('/products', products.getProducts);

// ── PRODUCTS (admin) ──
router.get   ('/admin/products',     protect, adminOnly, products.getAllProducts);
router.post  ('/admin/products',     protect, adminOnly, products.createProduct);
router.put   ('/admin/products/:id', protect, adminOnly, products.updateProduct);
router.delete('/admin/products/:id', protect, adminOnly, products.deleteProduct);

// ── ORDERS (public) ──
router.post('/orders', orders.placeOrder);

// ── ORDERS (admin) ──
router.get('/admin/orders',          protect, adminOnly, orders.getAllOrders);
router.get('/admin/orders/:id',      protect, adminOnly, orders.getOrder);
router.put('/admin/orders/:id',      protect, adminOnly, orders.updateOrderStatus);
router.get('/admin/stats',           protect, adminOnly, orders.getStats);

// ── CONTACT (public) ──
router.post('/contact', misc.submitContact);

// ── CONTACT (admin) ──
router.get('/admin/messages',        protect, adminOnly, misc.getMessages);
router.put('/admin/messages/:id',    protect, adminOnly, misc.markRead);

// ── COUPONS (public) ──
router.post('/coupons/validate', misc.validateCoupon);

// ── COUPONS (admin) ──
router.get ('/admin/coupons',        protect, adminOnly, misc.getCoupons);
router.post('/admin/coupons',        protect, adminOnly, misc.createCoupon);
router.put ('/admin/coupons/:id',    protect, adminOnly, misc.toggleCoupon);

module.exports = router;
