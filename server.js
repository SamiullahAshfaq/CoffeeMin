import express from 'express';
import sql from 'mssql';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Database configuration
const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE,
  options: {
    encrypt: true,
    trustServerCertificate: true
  }
};

// SKU Generation Function
function generateSKU(category, productName) {
  const categoryCode = category.substring(0, 3).toUpperCase();
  const nameCode = productName.replace(/\s+/g, '').substring(0, 3).toUpperCase();
  const timestamp = Date.now().toString().slice(-6);
  return `${categoryCode}-${nameCode}-${timestamp}`;
}

// Shelf Life Estimation (in days)
function getShelfLife(category) {
  const shelfLifeMap = {
    'Coffee': 365,
    'Tea': 730,
    'Pastry': 7,
    'Sandwich': 2,
    'Beverage': 30
  };
  return shelfLifeMap[category] || 30;
}

// Initialize database and tables
async function initializeDatabase() {
  try {
    await sql.connect(config);
    
    // Table 1: Products
    await sql.query`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Products' AND xtype='U')
      CREATE TABLE Products (
        ProductID INT PRIMARY KEY IDENTITY(1,1),
        SKU NVARCHAR(50) UNIQUE NOT NULL,
        ProductName NVARCHAR(100) NOT NULL,
        Category NVARCHAR(50) NOT NULL,
        Price DECIMAL(10,2) NOT NULL,
        StockQuantity INT NOT NULL,
        ReorderLevel INT DEFAULT 10,
        ExpiryDate DATE,
        CreatedDate DATETIME DEFAULT GETDATE()
      )
    `;
    
    // Table 2: Suppliers
    await sql.query`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Suppliers' AND xtype='U')
      CREATE TABLE Suppliers (
        SupplierID INT PRIMARY KEY IDENTITY(1,1),
        SupplierName NVARCHAR(100) NOT NULL,
        ContactPerson NVARCHAR(100),
        Phone NVARCHAR(20),
        Email NVARCHAR(100),
        Address NVARCHAR(200),
        City NVARCHAR(50),
        CreatedDate DATETIME DEFAULT GETDATE()
      )
    `;
    
    // Table 3: ProductSuppliers (Junction table)
    await sql.query`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='ProductSuppliers' AND xtype='U')
      CREATE TABLE ProductSuppliers (
        ProductSupplierID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT FOREIGN KEY REFERENCES Products(ProductID),
        SupplierID INT FOREIGN KEY REFERENCES Suppliers(SupplierID),
        CostPerUnit DECIMAL(10,2) NOT NULL,
        LastSupplyDate DATETIME DEFAULT GETDATE(),
        QuantitySupplied INT NOT NULL
      )
    `;
    
    // Table 4: Inventory Adjustments
    await sql.query`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='InventoryAdjustments' AND xtype='U')
      CREATE TABLE InventoryAdjustments (
        AdjustmentID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT FOREIGN KEY REFERENCES Products(ProductID),
        AdjustmentType NVARCHAR(50) NOT NULL,
        Quantity INT NOT NULL,
        Reason NVARCHAR(200),
        AdjustedBy NVARCHAR(100),
        AdjustmentDate DATETIME DEFAULT GETDATE()
      )
    `;
    
    // Table 5: Orders
    await sql.query`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Orders' AND xtype='U')
      CREATE TABLE Orders (
        OrderID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT FOREIGN KEY REFERENCES Products(ProductID),
        OrderDate DATETIME DEFAULT GETDATE(),
        Quantity INT NOT NULL,
        TotalAmount DECIMAL(10,2) NOT NULL,
        CustomerName NVARCHAR(100),
        OrderStatus NVARCHAR(50) DEFAULT 'Completed'
      )
    `;
    
    console.log('Database initialized successfully');
  } catch (err) {
    console.error('Database initialization error:', err);
  }
}

initializeDatabase();

// ============ INSERT OPERATIONS ============

// Insert Product with Auto SKU and Expiry
app.post('/api/products', async (req, res) => {
  try {
    const { productName, category, price, stockQuantity, reorderLevel } = req.body;
    
    // Auto-generate SKU
    const sku = generateSKU(category, productName);
    
    // Auto-calculate expiry date
    const shelfLifeDays = getShelfLife(category);
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + shelfLifeDays);
    
    const pool = await sql.connect(config);
    await pool.request()
      .input('sku', sql.NVarChar, sku)
      .input('productName', sql.NVarChar, productName)
      .input('category', sql.NVarChar, category)
      .input('price', sql.Decimal(10, 2), price)
      .input('stockQuantity', sql.Int, stockQuantity)
      .input('reorderLevel', sql.Int, reorderLevel || 10)
      .input('expiryDate', sql.Date, expiryDate)
      .query('INSERT INTO Products (SKU, ProductName, Category, Price, StockQuantity, ReorderLevel, ExpiryDate) VALUES (@sku, @productName, @category, @price, @stockQuantity, @reorderLevel, @expiryDate)');
    
    res.json({ success: true, message: 'Product added successfully', sku: sku });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Insert Supplier
app.post('/api/suppliers', async (req, res) => {
  try {
    const { supplierName, contactPerson, phone, email, address, city } = req.body;
    const pool = await sql.connect(config);
    await pool.request()
      .input('supplierName', sql.NVarChar, supplierName)
      .input('contactPerson', sql.NVarChar, contactPerson)
      .input('phone', sql.NVarChar, phone)
      .input('email', sql.NVarChar, email)
      .input('address', sql.NVarChar, address)
      .input('city', sql.NVarChar, city)
      .query('INSERT INTO Suppliers (SupplierName, ContactPerson, Phone, Email, Address, City) VALUES (@supplierName, @contactPerson, @phone, @email, @address, @city)');
    
    res.json({ success: true, message: 'Supplier added successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Link Product to Supplier
app.post('/api/product-suppliers', async (req, res) => {
  try {
    const { productId, supplierId, costPerUnit, quantitySupplied } = req.body;
    const pool = await sql.connect(config);
    await pool.request()
      .input('productId', sql.Int, productId)
      .input('supplierId', sql.Int, supplierId)
      .input('costPerUnit', sql.Decimal(10, 2), costPerUnit)
      .input('quantitySupplied', sql.Int, quantitySupplied)
      .query('INSERT INTO ProductSuppliers (ProductID, SupplierID, CostPerUnit, QuantitySupplied) VALUES (@productId, @supplierId, @costPerUnit, @quantitySupplied)');
    
    res.json({ success: true, message: 'Product-Supplier link added successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Insert Inventory Adjustment
app.post('/api/adjustments', async (req, res) => {
  try {
    const { productId, adjustmentType, quantity, reason, adjustedBy } = req.body;
    const pool = await sql.connect(config);
    
    // Record the adjustment
    await pool.request()
      .input('productId', sql.Int, productId)
      .input('adjustmentType', sql.NVarChar, adjustmentType)
      .input('quantity', sql.Int, quantity)
      .input('reason', sql.NVarChar, reason)
      .input('adjustedBy', sql.NVarChar, adjustedBy)
      .query('INSERT INTO InventoryAdjustments (ProductID, AdjustmentType, Quantity, Reason, AdjustedBy) VALUES (@productId, @adjustmentType, @quantity, @reason, @adjustedBy)');
    
    // Update stock based on adjustment type
    // Negative adjustments: Damaged, Expired, Lost
    // Positive adjustments: Return, Recount (if adding back)
    const stockChange = ['Damaged', 'Expired', 'Lost'].includes(adjustmentType) ? -quantity : quantity;
    
    await pool.request()
      .input('productId', sql.Int, productId)
      .input('stockChange', sql.Int, stockChange)
      .query('UPDATE Products SET StockQuantity = StockQuantity + @stockChange WHERE ProductID = @productId');
    
    res.json({ success: true, message: 'Adjustment recorded and stock updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Insert Order
app.post('/api/orders', async (req, res) => {
  try {
    const { productId, quantity, totalAmount, customerName, orderStatus } = req.body;
    const pool = await sql.connect(config);
    
    // Record the order
    await pool.request()
      .input('productId', sql.Int, productId)
      .input('quantity', sql.Int, quantity)
      .input('totalAmount', sql.Decimal(10, 2), totalAmount)
      .input('customerName', sql.NVarChar, customerName)
      .input('orderStatus', sql.NVarChar, orderStatus || 'Completed')
      .query('INSERT INTO Orders (ProductID, Quantity, TotalAmount, CustomerName, OrderStatus) VALUES (@productId, @quantity, @totalAmount, @customerName, @orderStatus)');
    
    // Reduce stock when order is placed
    await pool.request()
      .input('productId', sql.Int, productId)
      .input('quantity', sql.Int, quantity)
      .query('UPDATE Products SET StockQuantity = StockQuantity - @quantity WHERE ProductID = @productId');
    
    res.json({ success: true, message: 'Order recorded and stock updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ============ RETRIEVAL OPERATIONS ============

// Autocomplete search for products
app.get('/api/products/autocomplete/:query', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('query', sql.NVarChar, `%${req.params.query}%`)
      .query('SELECT TOP 10 ProductID, ProductName, SKU, Category, Price FROM Products WHERE ProductName LIKE @query OR SKU LIKE @query ORDER BY ProductName');
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get comprehensive product report
app.get('/api/products/report/:productId', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const productId = req.params.productId;
    
    // Get product details
    const product = await pool.request()
      .input('productId', sql.Int, productId)
      .query('SELECT * FROM Products WHERE ProductID = @productId');
    
    // Get suppliers
    const suppliers = await pool.request()
      .input('productId', sql.Int, productId)
      .query(`
        SELECT s.*, ps.CostPerUnit, ps.QuantitySupplied, ps.LastSupplyDate
        FROM Suppliers s
        INNER JOIN ProductSuppliers ps ON s.SupplierID = ps.SupplierID
        WHERE ps.ProductID = @productId
      `);
    
    // Get adjustments
    const adjustments = await pool.request()
      .input('productId', sql.Int, productId)
      .query('SELECT * FROM InventoryAdjustments WHERE ProductID = @productId ORDER BY AdjustmentDate DESC');
    
    // Get orders
    const orders = await pool.request()
      .input('productId', sql.Int, productId)
      .query('SELECT * FROM Orders WHERE ProductID = @productId ORDER BY OrderDate DESC');
    
    res.json({
      product: product.recordset[0],
      suppliers: suppliers.recordset,
      adjustments: adjustments.recordset,
      orders: orders.recordset
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get today's activity report
app.get('/api/reports/today', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    
    // Today's orders
    const orders = await pool.request().query(`
      SELECT o.*, p.ProductName, p.SKU, p.Category
      FROM Orders o
      INNER JOIN Products p ON o.ProductID = p.ProductID
      WHERE CAST(o.OrderDate AS DATE) = CAST(GETDATE() AS DATE)
      ORDER BY o.OrderDate DESC
    `);
    
    // Today's adjustments
    const adjustments = await pool.request().query(`
      SELECT a.*, p.ProductName, p.SKU
      FROM InventoryAdjustments a
      INNER JOIN Products p ON a.ProductID = p.ProductID
      WHERE CAST(a.AdjustmentDate AS DATE) = CAST(GETDATE() AS DATE)
      ORDER BY a.AdjustmentDate DESC
    `);
    
    // Today's supplies
    const supplies = await pool.request().query(`
      SELECT ps.*, p.ProductName, p.SKU, s.SupplierName
      FROM ProductSuppliers ps
      INNER JOIN Products p ON ps.ProductID = p.ProductID
      INNER JOIN Suppliers s ON ps.SupplierID = s.SupplierID
      WHERE CAST(ps.LastSupplyDate AS DATE) = CAST(GETDATE() AS DATE)
      ORDER BY ps.LastSupplyDate DESC
    `);
    
    // Low stock alerts
    const lowStock = await pool.request().query(`
      SELECT * FROM Products 
      WHERE StockQuantity <= ReorderLevel
      ORDER BY StockQuantity ASC
    `);
    
    res.json({
      orders: orders.recordset,
      adjustments: adjustments.recordset,
      supplies: supplies.recordset,
      lowStockAlerts: lowStock.recordset,
      date: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Compare two products
app.get('/api/products/compare', async (req, res) => {
  try {
    const { id1, id2 } = req.query;
    const pool = await sql.connect(config);
    
    const product1 = await pool.request()
      .input('id', sql.Int, id1)
      .query(`
        SELECT p.*, 
          (SELECT COUNT(*) FROM Orders WHERE ProductID = p.ProductID) as TotalOrders,
          (SELECT SUM(Quantity) FROM Orders WHERE ProductID = p.ProductID) as TotalSold
        FROM Products p WHERE p.ProductID = @id
      `);
    
    const product2 = await pool.request()
      .input('id', sql.Int, id2)
      .query(`
        SELECT p.*, 
          (SELECT COUNT(*) FROM Orders WHERE ProductID = p.ProductID) as TotalOrders,
          (SELECT SUM(Quantity) FROM Orders WHERE ProductID = p.ProductID) as TotalSold
        FROM Products p WHERE p.ProductID = @id
      `);
    
    res.json({
      product1: product1.recordset[0],
      product2: product2.recordset[0]
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all products
app.get('/api/products/all', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request().query('SELECT * FROM Products ORDER BY CreatedDate DESC');
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get products by category
app.get('/api/products/category/:category', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('category', sql.NVarChar, req.params.category)
      .query('SELECT * FROM Products WHERE Category = @category ORDER BY ProductName');
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get low stock products
app.get('/api/products/low-stock', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .query('SELECT * FROM Products WHERE StockQuantity <= ReorderLevel ORDER BY StockQuantity ASC');
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get products by price range
app.get('/api/products/price-range', async (req, res) => {
  try {
    const { min, max } = req.query;
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('minPrice', sql.Decimal(10, 2), min || 0)
      .input('maxPrice', sql.Decimal(10, 2), max || 9999)
      .query('SELECT * FROM Products WHERE Price BETWEEN @minPrice AND @maxPrice ORDER BY Price');
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get expiring products with optional days parameter
app.get('/api/products/expiring', async (req, res) => {
  try {
    const days = req.query.days || 30; // Default to 30 days
    const specificDate = req.query.date; // Optional specific date
    
    const pool = await sql.connect(config);
    let query;
    
    if (specificDate) {
      query = `SELECT * FROM Products WHERE ExpiryDate IS NOT NULL 
               AND CONVERT(date, ExpiryDate) <= @specificDate 
               AND CONVERT(date, ExpiryDate) >= CONVERT(date, GETDATE())
               ORDER BY ExpiryDate ASC`;
    } else {
      query = `SELECT * FROM Products WHERE ExpiryDate IS NOT NULL 
               AND ExpiryDate <= DATEADD(day, @days, GETDATE()) 
               AND ExpiryDate >= GETDATE()
               ORDER BY ExpiryDate ASC`;
    }
    
    const request = pool.request();
    if (specificDate) {
      request.input('specificDate', sql.Date, specificDate);
    } else {
      request.input('days', sql.Int, days);
    }
    
    const result = await request.query(query);
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Advanced combined filters
app.get('/api/products/advanced', async (req, res) => {
  try {
    const { category, minPrice, maxPrice, stockLevel, expiring } = req.query;
    
    const pool = await sql.connect(config);
    let conditions = ['1=1']; // Always true base condition
    const request = pool.request();
    
    // Category filter
    if (category) {
      conditions.push('Category = @category');
      request.input('category', sql.NVarChar, category);
    }
    
    // Price range filter
    if (minPrice) {
      conditions.push('Price >= @minPrice');
      request.input('minPrice', sql.Decimal(10, 2), parseFloat(minPrice));
    }
    if (maxPrice) {
      conditions.push('Price <= @maxPrice');
      request.input('maxPrice', sql.Decimal(10, 2), parseFloat(maxPrice));
    }
    
    // Stock level filter
    if (stockLevel === 'low') {
      conditions.push('StockQuantity <= ReorderLevel');
    } else if (stockLevel === 'normal') {
      conditions.push('StockQuantity > ReorderLevel AND StockQuantity <= 50');
    } else if (stockLevel === 'high') {
      conditions.push('StockQuantity > 50');
    }
    
    // Expiring filter
    if (expiring === 'true') {
      conditions.push('ExpiryDate IS NOT NULL AND ExpiryDate <= DATEADD(day, 30, GETDATE()) AND ExpiryDate >= GETDATE()');
    }
    
    const query = `SELECT * FROM Products WHERE ${conditions.join(' AND ')} ORDER BY ProductName`;
    const result = await request.query(query);
    
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all suppliers with their products
app.get('/api/suppliers/all', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request().query(`
      SELECT s.*, 
        STRING_AGG(p.ProductName, ', ') as ProductsSupplied,
        COUNT(DISTINCT ps.ProductID) as ProductCount
      FROM Suppliers s
      LEFT JOIN ProductSuppliers ps ON s.SupplierID = ps.SupplierID
      LEFT JOIN Products p ON ps.ProductID = p.ProductID
      GROUP BY s.SupplierID, s.SupplierName, s.ContactPerson, s.Phone, s.Email, s.Address, s.City, s.CreatedDate
      ORDER BY s.SupplierName
    `);
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all orders
app.get('/api/orders/all', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request().query(`
      SELECT o.*, p.ProductName, p.SKU, p.Category, p.Price
      FROM Orders o
      INNER JOIN Products p ON o.ProductID = p.ProductID
      ORDER BY o.OrderDate DESC
    `);
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all adjustments
app.get('/api/adjustments/all', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request().query(`
      SELECT a.*, p.ProductName, p.SKU, p.Category
      FROM InventoryAdjustments a
      INNER JOIN Products p ON a.ProductID = p.ProductID
      ORDER BY a.AdjustmentDate DESC
    `);
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helper endpoints
app.get('/api/categories', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .query('SELECT DISTINCT Category FROM Products ORDER BY Category');
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/products/list', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .query('SELECT ProductID, ProductName, SKU, Category, Price FROM Products ORDER BY ProductName');
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get product price by ID
app.get('/api/products/price/:productId', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('productId', sql.Int, req.params.productId)
      .query('SELECT Price FROM Products WHERE ProductID = @productId');
    if (result.recordset.length > 0) {
      res.json({ price: result.recordset[0].Price });
    } else {
      res.status(404).json({ error: 'Product not found' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/suppliers/list', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .query('SELECT SupplierID, SupplierName, City FROM Suppliers ORDER BY SupplierName');
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});