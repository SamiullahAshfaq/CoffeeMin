USE master;
ALTER DATABASE coffeeMin SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
DROP DATABASE coffeeMin;



CREATE DATABASE coffeeMin


-- ============================================
-- Coffee Shop Inventory Management System
-- Database Setup and Sample Data Script
-- ============================================

-- Create Database (if not exists)
IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'coffeeMin')
BEGIN
    CREATE DATABASE coffeeMin;
END
GO

USE coffeeMin;
GO

-- ============================================
-- DROP TABLES (if they exist - for clean setup)
-- ============================================
IF OBJECT_ID('Orders', 'U') IS NOT NULL DROP TABLE Orders;
IF OBJECT_ID('InventoryAdjustments', 'U') IS NOT NULL DROP TABLE InventoryAdjustments;
IF OBJECT_ID('ProductSuppliers', 'U') IS NOT NULL DROP TABLE ProductSuppliers;
IF OBJECT_ID('Products', 'U') IS NOT NULL DROP TABLE Products;
IF OBJECT_ID('Suppliers', 'U') IS NOT NULL DROP TABLE Suppliers;
GO

-- ============================================
-- CREATE TABLES
-- ============================================

-- Table 1: Products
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
);
GO

-- Table 2: Suppliers
CREATE TABLE Suppliers (
    SupplierID INT PRIMARY KEY IDENTITY(1,1),
    SupplierName NVARCHAR(100) NOT NULL,
    ContactPerson NVARCHAR(100),
    Phone NVARCHAR(20),
    Email NVARCHAR(100),
    Address NVARCHAR(200),
    City NVARCHAR(50),
    CreatedDate DATETIME DEFAULT GETDATE()
);
GO

-- Table 3: ProductSuppliers (Junction table)
CREATE TABLE ProductSuppliers (
    ProductSupplierID INT PRIMARY KEY IDENTITY(1,1),
    ProductID INT FOREIGN KEY REFERENCES Products(ProductID),
    SupplierID INT FOREIGN KEY REFERENCES Suppliers(SupplierID),
    CostPerUnit DECIMAL(10,2) NOT NULL,
    LastSupplyDate DATETIME DEFAULT GETDATE(),
    QuantitySupplied INT NOT NULL
);
GO

-- Table 4: Inventory Adjustments
CREATE TABLE InventoryAdjustments (
    AdjustmentID INT PRIMARY KEY IDENTITY(1,1),
    ProductID INT FOREIGN KEY REFERENCES Products(ProductID),
    AdjustmentType NVARCHAR(50) NOT NULL,
    Quantity INT NOT NULL,
    Reason NVARCHAR(200),
    AdjustedBy NVARCHAR(100),
    AdjustmentDate DATETIME DEFAULT GETDATE()
);
GO

-- Table 5: Orders
CREATE TABLE Orders (
    OrderID INT PRIMARY KEY IDENTITY(1,1),
    ProductID INT FOREIGN KEY REFERENCES Products(ProductID),
    OrderDate DATETIME DEFAULT GETDATE(),
    Quantity INT NOT NULL,
    TotalAmount DECIMAL(10,2) NOT NULL,
    CustomerName NVARCHAR(100),
    OrderStatus NVARCHAR(50) DEFAULT 'Completed'
);
GO

PRINT 'Tables created successfully!';
GO

-- ============================================
-- INSERT SAMPLE DATA
-- ============================================

-- Insert Products
INSERT INTO Products (SKU, ProductName, Category, Price, StockQuantity, ReorderLevel, ExpiryDate)
VALUES 
    ('COF-ESP-001', 'Espresso', 'Coffee', 3.50, 100, 15, DATEADD(YEAR, 1, GETDATE())),
    ('COF-LAT-002', 'Latte', 'Coffee', 4.50, 80, 15, DATEADD(YEAR, 1, GETDATE())),
    ('COF-CAP-003', 'Cappuccino', 'Coffee', 4.00, 90, 15, DATEADD(YEAR, 1, GETDATE())),
    ('COF-AME-004', 'Americano', 'Coffee', 3.00, 120, 20, DATEADD(YEAR, 1, GETDATE())),
    ('COF-MOC-005', 'Mocha', 'Coffee', 5.00, 60, 10, DATEADD(YEAR, 1, GETDATE())),
    
    ('TEA-GRE-001', 'Green Tea', 'Tea', 2.50, 150, 25, DATEADD(YEAR, 2, GETDATE())),
    ('TEA-BLA-002', 'Black Tea', 'Tea', 2.50, 140, 25, DATEADD(YEAR, 2, GETDATE())),
    ('TEA-CHA-003', 'Chai Latte', 'Tea', 4.00, 70, 15, DATEADD(YEAR, 2, GETDATE())),
    
    ('PAS-CRO-001', 'Croissant', 'Pastry', 3.00, 50, 20, DATEADD(DAY, 7, GETDATE())),
    ('PAS-MUF-002', 'Blueberry Muffin', 'Pastry', 3.50, 45, 20, DATEADD(DAY, 7, GETDATE())),
    ('PAS-DON-003', 'Chocolate Donut', 'Pastry', 2.50, 60, 25, DATEADD(DAY, 7, GETDATE())),
    ('PAS-BRO-004', 'Brownie', 'Pastry', 4.00, 40, 15, DATEADD(DAY, 7, GETDATE())),
    
    ('SAN-CHI-001', 'Chicken Sandwich', 'Sandwich', 6.50, 30, 10, DATEADD(DAY, 2, GETDATE())),
    ('SAN-VEG-002', 'Veggie Sandwich', 'Sandwich', 5.50, 35, 10, DATEADD(DAY, 2, GETDATE())),
    ('SAN-TUN-003', 'Tuna Sandwich', 'Sandwich', 6.00, 25, 8, DATEADD(DAY, 2, GETDATE())),
    
    ('BEV-ORA-001', 'Orange Juice', 'Beverage', 3.50, 80, 15, DATEADD(DAY, 30, GETDATE())),
    ('BEV-APP-002', 'Apple Juice', 'Beverage', 3.50, 75, 15, DATEADD(DAY, 30, GETDATE())),
    ('BEV-WAT-003', 'Bottled Water', 'Beverage', 1.50, 200, 50, DATEADD(DAY, 180, GETDATE()));
GO

PRINT 'Products inserted successfully!';
GO

-- Insert Suppliers
INSERT INTO Suppliers (SupplierName, ContactPerson, Phone, Email, Address, City)
VALUES 
    ('Premium Coffee Beans Co.', 'John Smith', '+1-555-0101', 'john@premiumcoffee.com', '123 Coffee Street', 'Seattle'),
    ('Fresh Tea Imports', 'Sarah Johnson', '+1-555-0102', 'sarah@freshtea.com', '456 Tea Avenue', 'Portland'),
    ('Daily Bakery Supply', 'Mike Brown', '+1-555-0103', 'mike@dailybakery.com', '789 Bakery Lane', 'New York'),
    ('Fresh Food Distributors', 'Emily Davis', '+1-555-0104', 'emily@freshfood.com', '321 Food Plaza', 'Chicago'),
    ('Beverage Wholesale Inc.', 'David Wilson', '+1-555-0105', 'david@bevwholesale.com', '654 Drink Boulevard', 'Los Angeles');
GO

PRINT 'Suppliers inserted successfully!';
GO

-- Insert ProductSuppliers (Linking Products to Suppliers)
INSERT INTO ProductSuppliers (ProductID, SupplierID, CostPerUnit, QuantitySupplied, LastSupplyDate)
VALUES 
    -- Coffee products from Premium Coffee Beans Co.
    (1, 1, 2.00, 100, DATEADD(DAY, -5, GETDATE())),
    (2, 1, 2.50, 80, DATEADD(DAY, -5, GETDATE())),
    (3, 1, 2.25, 90, DATEADD(DAY, -5, GETDATE())),
    (4, 1, 1.75, 120, DATEADD(DAY, -5, GETDATE())),
    (5, 1, 2.75, 60, DATEADD(DAY, -5, GETDATE())),
    
    -- Tea products from Fresh Tea Imports
    (6, 2, 1.50, 150, DATEADD(DAY, -3, GETDATE())),
    (7, 2, 1.50, 140, DATEADD(DAY, -3, GETDATE())),
    (8, 2, 2.25, 70, DATEADD(DAY, -3, GETDATE())),
    
    -- Pastries from Daily Bakery Supply
    (9, 3, 1.50, 50, DATEADD(DAY, -1, GETDATE())),
    (10, 3, 1.75, 45, DATEADD(DAY, -1, GETDATE())),
    (11, 3, 1.25, 60, DATEADD(DAY, -1, GETDATE())),
    (12, 3, 2.00, 40, DATEADD(DAY, -1, GETDATE())),
    
    -- Sandwiches from Fresh Food Distributors
    (13, 4, 4.00, 30, GETDATE()),
    (14, 4, 3.50, 35, GETDATE()),
    (15, 4, 3.75, 25, GETDATE()),
    
    -- Beverages from Beverage Wholesale Inc.
    (16, 5, 2.00, 80, DATEADD(DAY, -2, GETDATE())),
    (17, 5, 2.00, 75, DATEADD(DAY, -2, GETDATE())),
    (18, 5, 0.75, 200, DATEADD(DAY, -2, GETDATE()));
GO

PRINT 'Product-Supplier links inserted successfully!';
GO

-- Insert Orders
INSERT INTO Orders (ProductID, Quantity, TotalAmount, CustomerName, OrderDate, OrderStatus)
VALUES 
    (1, 2, 7.00, 'Alice Cooper', DATEADD(HOUR, -2, GETDATE()), 'Completed'),
    (2, 1, 4.50, 'Bob Martin', DATEADD(HOUR, -1, GETDATE()), 'Completed'),
    (9, 3, 9.00, 'Charlie Brown', GETDATE(), 'Completed'),
    (13, 2, 13.00, 'Diana Ross', DATEADD(DAY, -1, GETDATE()), 'Completed'),
    (6, 4, 10.00, 'Edward King', DATEADD(DAY, -1, GETDATE()), 'Completed'),
    (3, 2, 8.00, 'Fiona Apple', DATEADD(DAY, -2, GETDATE()), 'Completed'),
    (16, 3, 10.50, 'George Harrison', DATEADD(DAY, -2, GETDATE()), 'Completed'),
    (10, 5, 17.50, 'Helen Hunt', DATEADD(DAY, -3, GETDATE()), 'Completed'),
    (4, 3, 9.00, 'Ian McKellen', DATEADD(DAY, -3, GETDATE()), 'Completed'),
    (18, 10, 15.00, 'Julia Roberts', DATEADD(DAY, -4, GETDATE()), 'Completed');
GO

PRINT 'Orders inserted successfully!';
GO

-- Insert Inventory Adjustments
INSERT INTO InventoryAdjustments (ProductID, AdjustmentType, Quantity, Reason, AdjustedBy, AdjustmentDate)
VALUES 
    (9, 'Damaged', -5, 'Dropped during restocking', 'Manager John', DATEADD(DAY, -2, GETDATE())),
    (13, 'Expired', -3, 'Past expiry date', 'Manager John', DATEADD(DAY, -1, GETDATE())),
    (11, 'Recount', 2, 'Inventory recount correction', 'Staff Sarah', GETDATE()),
    (6, 'Return', 10, 'Customer bulk return - unopened', 'Cashier Mike', DATEADD(DAY, -3, GETDATE()));
GO

PRINT 'Inventory adjustments inserted successfully!';
GO

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

PRINT '========================================';
PRINT 'DATA VERIFICATION';
PRINT '========================================';

SELECT COUNT(*) AS TotalProducts FROM Products;
SELECT COUNT(*) AS TotalSuppliers FROM Suppliers;
SELECT COUNT(*) AS TotalProductSupplierLinks FROM ProductSuppliers;
SELECT COUNT(*) AS TotalOrders FROM Orders;
SELECT COUNT(*) AS TotalAdjustments FROM InventoryAdjustments;

PRINT '========================================';
PRINT 'LOW STOCK ALERTS';
PRINT '========================================';

SELECT ProductName, StockQuantity, ReorderLevel, Category
FROM Products
WHERE StockQuantity <= ReorderLevel
ORDER BY StockQuantity ASC;

PRINT '========================================';
PRINT 'DATABASE SETUP COMPLETE!';
PRINT 'You can now run your Node.js application';
PRINT '========================================';
GO