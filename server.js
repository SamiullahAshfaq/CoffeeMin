const express = require('express');
const sql = require('mssql');
const path = require('path');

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

// Initialize database and tables
async function initializeDatabase() {
  try {
    await sql.connect(config);
    
    // Create Products table
    await sql.query`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Products' AND xtype='U')
      CREATE TABLE Products (
        ProductID INT PRIMARY KEY IDENTITY(1,1),
        ProductName NVARCHAR(100) NOT NULL,
        Category NVARCHAR(50) NOT NULL,
        Price DECIMAL(10,2) NOT NULL,
        StockQuantity INT NOT NULL,
        CreatedDate DATETIME DEFAULT GETDATE()
      )
    `;
    
    // Create Suppliers table
    await sql.query`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Suppliers' AND xtype='U')
      CREATE TABLE Suppliers (
        SupplierID INT PRIMARY KEY IDENTITY(1,1),
        ProductID INT FOREIGN KEY REFERENCES Products(ProductID),
        SupplierName NVARCHAR(100) NOT NULL,
        ContactPerson NVARCHAR(100),
        Phone NVARCHAR(20),
        Email NVARCHAR(100),
        SupplyDate DATETIME DEFAULT GETDATE(),
        QuantitySupplied INT NOT NULL,
        CostPerUnit DECIMAL(10,2) NOT NULL
      )
    `;
    
    console.log('Database initialized successfully');
  } catch (err) {
    console.error('Database initialization error:', err);
  }
}

initializeDatabase();

// Insert Product
app.post('/api/products', async (req, res) => {
  try {
    const { productName, category, price, stockQuantity } = req.body;
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('productName', sql.NVarChar, productName)
      .input('category', sql.NVarChar, category)
      .input('price', sql.Decimal(10, 2), price)
      .input('stockQuantity', sql.Int, stockQuantity)
      .query('INSERT INTO Products (ProductName, Category, Price, StockQuantity) VALUES (@productName, @category, @price, @stockQuantity)');
    
    res.json({ success: true, message: 'Product added successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Insert Supplier
app.post('/api/suppliers', async (req, res) => {
  try {
    const { productId, supplierName, contactPerson, phone, email, quantitySupplied, costPerUnit } = req.body;
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('productId', sql.Int, productId)
      .input('supplierName', sql.NVarChar, supplierName)
      .input('contactPerson', sql.NVarChar, contactPerson)
      .input('phone', sql.NVarChar, phone)
      .input('email', sql.NVarChar, email)
      .input('quantitySupplied', sql.Int, quantitySupplied)
      .input('costPerUnit', sql.Decimal(10, 2), costPerUnit)
      .query('INSERT INTO Suppliers (ProductID, SupplierName, ContactPerson, Phone, Email, QuantitySupplied, CostPerUnit) VALUES (@productId, @supplierName, @contactPerson, @phone, @email, @quantitySupplied, @costPerUnit)');
    
    res.json({ success: true, message: 'Supplier added successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Retrieval 1: Get all products
app.get('/api/products/all', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request().query('SELECT * FROM Products ORDER BY CreatedDate DESC');
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Retrieval 2: Get products by category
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

// Retrieval 3: Get low stock products (quantity < 20)
app.get('/api/products/low-stock', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .query('SELECT * FROM Products WHERE StockQuantity < 20 ORDER BY StockQuantity ASC');
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Retrieval 4: Get products by price range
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

// Retrieval 5: Get all suppliers with product details
app.get('/api/suppliers/all', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request().query(`
      SELECT s.SupplierID, s.SupplierName, s.ContactPerson, s.Phone, s.Email, 
             s.SupplyDate, s.QuantitySupplied, s.CostPerUnit,
             p.ProductName, p.Category, p.Price
      FROM Suppliers s
      INNER JOIN Products p ON s.ProductID = p.ProductID
      ORDER BY s.SupplyDate DESC
    `);
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Retrieval 6: Get suppliers by product
app.get('/api/suppliers/product/:productId', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .input('productId', sql.Int, req.params.productId)
      .query(`
        SELECT s.SupplierID, s.SupplierName, s.ContactPerson, s.Phone, s.Email,
               s.SupplyDate, s.QuantitySupplied, s.CostPerUnit,
               p.ProductName, p.Category
        FROM Suppliers s
        INNER JOIN Products p ON s.ProductID = p.ProductID
        WHERE s.ProductID = @productId
        ORDER BY s.SupplyDate DESC
      `);
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all categories (for dropdown)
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

// Get products for dropdown (ID and Name)
app.get('/api/products/list', async (req, res) => {
  try {
    const pool = await sql.connect(config);
    const result = await pool.request()
      .query('SELECT ProductID, ProductName, Category FROM Products ORDER BY ProductName');
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});