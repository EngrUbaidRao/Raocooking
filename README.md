# 🌿 Rao Cooking — Backend + Admin Panel

Complete Node.js backend with PostgreSQL database and Admin Dashboard.

---

## 📁 Project Structure

```
rao-cooking-backend/
├── src/
│   ├── server.js              ← Main server (entry point)
│   ├── config/
│   │   ├── database.js        ← PostgreSQL connection
│   │   └── setupDatabase.js   ← Creates all tables + seeds data
│   ├── controllers/
│   │   ├── authController.js  ← Admin login
│   │   ├── orderController.js ← Orders + dashboard stats
│   │   ├── productController.js
│   │   └── miscController.js  ← Coupons + contact messages
│   ├── middleware/
│   │   └── auth.js            ← JWT protection
│   └── routes/
│       └── index.js           ← All API routes
├── admin/
│   └── index.html             ← Full Admin Dashboard
├── .env.example               ← Environment variables template
├── package.json
├── Procfile                   ← For Railway/Render
└── README.md
```

---

## 🚀 DEPLOY ON RAILWAY (Free — Recommended)

### Step 1 — Create GitHub Repo
1. GitHub.com pe jao → New Repository → `rao-cooking-backend`
2. Is folder ke saare files upload karo

### Step 2 — Create PostgreSQL on Railway
1. railway.app pe jao → Login with GitHub
2. **New Project** → **Provision PostgreSQL**
3. PostgreSQL card pe click karo → **Variables** tab
4. `DATABASE_URL` copy karo (postgresql://...)

### Step 3 — Deploy Backend on Railway
1. Railway dashboard → **New Service** → **GitHub Repo**
2. Apna `rao-cooking-backend` repo select karo
3. **Variables** tab mein yeh add karo:

```
DATABASE_URL     = (jo Step 2 mein mila)
JWT_SECRET       = rao_cooking_secret_key_2024_ubaid
ADMIN_EMAIL      = admin@raocooking.com
ADMIN_PASSWORD   = Admin@123456
NODE_ENV         = production
FRONTEND_URL     = *
```

4. Deploy ho jayega automatically!
5. **Settings** → apna domain milega: `https://your-app.railway.app`

### Step 4 — Setup Database
Railway deploy hone ke baad, Railway shell mein yeh run karo:
```
npm run setup-db
```
Ya locally:
```bash
DATABASE_URL="your_railway_db_url" node src/config/setupDatabase.js
```

---

## 🖥️ Admin Panel Access

```
https://your-app.railway.app/admin
```

**Login:**
- Email: `admin@raocooking.com`
- Password: `Admin@123456`

---

## 🔌 API Endpoints

### Public (Frontend use kare)
| Method | URL | Description |
|--------|-----|-------------|
| GET  | /api/products | All products |
| POST | /api/orders | Place order |
| POST | /api/coupons/validate | Validate coupon |
| POST | /api/contact | Send message |

### Admin (Token required)
| Method | URL | Description |
|--------|-----|-------------|
| POST | /api/auth/login | Admin login |
| GET  | /api/admin/stats | Dashboard stats |
| GET  | /api/admin/orders | All orders |
| PUT  | /api/admin/orders/:id | Update order status |
| GET/POST/PUT/DELETE | /api/admin/products | Product management |
| GET/POST/PUT | /api/admin/coupons | Coupon management |
| GET/PUT | /api/admin/messages | Contact messages |

---

## 🔗 Connect Frontend to Backend

Frontend `index.html` mein yeh JavaScript add karo:

```javascript
const BACKEND_URL = 'https://your-app.railway.app/api';

// Products fetch karo
const res = await fetch(BACKEND_URL + '/products');
const data = await res.json();

// Order place karo
await fetch(BACKEND_URL + '/orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    customerName: 'Ahmed',
    customerPhone: '0300-1234567',
    deliveryAddress: 'House 5, Block A',
    city: 'Karachi',
    items: [{ productId: 1, quantity: 2 }],
    couponUsed: 'RAO10'
  })
});
```

---

## 🔑 Default Credentials
- **Admin Email:** admin@raocooking.com
- **Admin Password:** Admin@123456
- ⚠️ Deploy ke baad password zaroor change karo!

---

## 🏷️ Default Coupon Codes
| Code | Discount |
|------|----------|
| RAO10 | 10% |
| ORGANIC15 | 15% |
| WELCOME20 | 20% |

---

Built by **Ubaid Rao** | 03184904272
