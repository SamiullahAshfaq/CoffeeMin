let autocompleteTimeout;
let currentViewMode = 'card'; // 'card' or 'table'
let currentDisplayData = null;
let currentDisplayType = null;

// Tab switching
function showTab(tab) {
  const insertSection = document.getElementById("insertSection");
  const retrieveSection = document.getElementById("retrieveSection");
  const insertTab = document.getElementById("insertTab");
  const retrieveTab = document.getElementById("retrieveTab");

  if (tab === "insert") {
    insertSection.classList.remove("hidden");
    retrieveSection.classList.add("hidden");
    insertTab.classList.add("bg-amber-600", "text-white");
    insertTab.classList.remove("bg-white", "text-amber-900");
    retrieveTab.classList.add("bg-white", "text-amber-900");
    retrieveTab.classList.remove("bg-amber-600", "text-white");
    loadDropdowns();
  } else {
    insertSection.classList.add("hidden");
    retrieveSection.classList.remove("hidden");
    retrieveTab.classList.add("bg-amber-600", "text-white");
    retrieveTab.classList.remove("bg-white", "text-amber-900");
    insertTab.classList.add("bg-white", "text-amber-900");
    insertTab.classList.remove("bg-amber-600", "text-white");
    loadFilters();
  }
}

// Smart Search Autocomplete
document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.getElementById("smartSearch");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      clearTimeout(autocompleteTimeout);
      const query = e.target.value.trim();

      if (query.length < 2) {
        document.getElementById("autocompleteResults").classList.add("hidden");
        return;
      }

      autocompleteTimeout = setTimeout(async () => {
        try {
          const response = await fetch(`/api/products/autocomplete/${query}`);
          const products = await response.json();
          displayAutocomplete(products);
        } catch (error) {
          console.error("Autocomplete error:", error);
        }
      }, 300);
    });
  }
  
  // Setup autocomplete for order product search
  setupProductAutocomplete('orderProductSearch', 'orderProductResults', 'orderProductId', (productId, productName, price) => {
    // Auto-calculate amount when product is selected
    const quantity = document.getElementById("orderQuantity").value;
    if (quantity) {
      document.getElementById("orderAmount").value = (price * quantity).toFixed(2);
    }
  });
  
  // Setup autocomplete for link product search
  setupProductAutocomplete('linkProductSearch', 'linkProductResults', 'linkProductId');
  
  // Setup autocomplete for adjustment product search
  setupProductAutocomplete('adjustProductSearch', 'adjustProductResults', 'adjustProductId');
  
  // Expiry filter change listener
  const expiryFilter = document.getElementById("expiryFilter");
  if (expiryFilter) {
    expiryFilter.addEventListener("change", (e) => {
      const customDateInput = document.getElementById("customExpiryDate");
      if (e.target.value === "custom") {
        customDateInput.classList.remove("hidden");
      } else {
        customDateInput.classList.add("hidden");
      }
    });
  }
  
  // Auto-calculate order amount
  const orderProductId = document.getElementById("orderProductId");
  const orderQuantity = document.getElementById("orderQuantity");
  const orderAmount = document.getElementById("orderAmount");
  
  if (orderProductId && orderQuantity && orderAmount) {
    const calculateAmount = async () => {
      const productId = orderProductId.value;
      const quantity = orderQuantity.value;
      
      if (productId && quantity) {
        try {
          const response = await fetch(`/api/products/price/${productId}`);
          const data = await response.json();
          const totalAmount = (data.price * quantity).toFixed(2);
          orderAmount.value = totalAmount;
        } catch (error) {
          console.error("Error calculating amount:", error);
        }
      }
    };
    
    orderQuantity.addEventListener("input", calculateAmount);
  }
  
  loadDropdowns();
});

// Setup product autocomplete for a specific input field
function setupProductAutocomplete(inputId, resultsId, hiddenFieldId, onSelectCallback) {
  const input = document.getElementById(inputId);
  const resultsContainer = document.getElementById(resultsId);
  const hiddenField = document.getElementById(hiddenFieldId);
  
  if (!input || !resultsContainer || !hiddenField) return;
  
  let timeout;
  
  input.addEventListener("input", (e) => {
    clearTimeout(timeout);
    const query = e.target.value.trim();
    
    if (query.length < 2) {
      resultsContainer.classList.add("hidden");
      hiddenField.value = "";
      return;
    }
    
    timeout = setTimeout(async () => {
      try {
        const response = await fetch(`/api/products/autocomplete/${query}`);
        const products = await response.json();
        displayProductAutocomplete(products, resultsContainer, input, hiddenField, onSelectCallback);
      } catch (error) {
        console.error("Autocomplete error:", error);
      }
    }, 300);
  });
  
  // Close dropdown when clicking outside
  document.addEventListener("click", (e) => {
    if (!input.contains(e.target) && !resultsContainer.contains(e.target)) {
      resultsContainer.classList.add("hidden");
    }
  });
}

// Display autocomplete results for product search
function displayProductAutocomplete(products, container, inputField, hiddenField, onSelectCallback) {
  if (products.length === 0) {
    container.classList.add("hidden");
    return;
  }
  
  let html = "";
  products.forEach((p) => {
    html += `
      <div class="px-4 py-3 hover:bg-blue-50 cursor-pointer border-b border-gray-100 transition autocomplete-item" 
           data-id="${p.ProductID}" 
           data-name="${p.ProductName}"
           data-price="${p.Price || 0}">
        <p class="font-semibold text-gray-800">${p.ProductName}</p>
        <p class="text-xs text-gray-500">${p.SKU} • ${p.Category}</p>
      </div>
    `;
  });
  
  container.innerHTML = html;
  container.classList.remove("hidden");
  
  // Add click handlers to items
  container.querySelectorAll('.autocomplete-item').forEach(item => {
    item.addEventListener('click', () => {
      const productId = item.getAttribute('data-id');
      const productName = item.getAttribute('data-name');
      const price = parseFloat(item.getAttribute('data-price'));
      
      inputField.value = productName;
      hiddenField.value = productId;
      container.classList.add("hidden");
      
      // Call the callback if provided
      if (onSelectCallback) {
        onSelectCallback(productId, productName, price);
      }
    });
  });
}

function displayAutocomplete(products) {
  const container = document.getElementById("autocompleteResults");
  if (products.length === 0) {
    container.classList.add("hidden");
    return;
  }

  let html = "";
  products.forEach((p) => {
    html += `
                    <div onclick="selectProduct(${p.ProductID})" class="px-6 py-3 hover:bg-purple-50 cursor-pointer border-b border-gray-100 transition">
                        <p class="font-semibold text-gray-800">${p.ProductName}</p>
                        <p class="text-sm text-gray-500">${p.SKU} • ${p.Category}</p>
                    </div>
                `;
  });
  container.innerHTML = html;
  container.classList.remove("hidden");
}

async function selectProduct(productId) {
  document.getElementById("autocompleteResults").classList.add("hidden");
  document.getElementById("smartSearch").value = "";

  try {
    const response = await fetch(`/api/products/report/${productId}`);
    const data = await response.json();
    displayProductReport(data);
  } catch (error) {
    alert("Error loading product details");
  }
}

// Load dropdowns
async function loadDropdowns() {
  try {
    const [products, suppliers] = await Promise.all([
      fetch("/api/products/list").then((r) => r.json()),
      fetch("/api/suppliers/list").then((r) => r.json()),
    ]);

    // Link Product-Supplier form - only suppliers dropdown needed now
    const linkSupplierSelect = document.getElementById("linkSupplierId");
    if (linkSupplierSelect) {
      linkSupplierSelect.innerHTML =
        '<option value="">Select Supplier *</option>';
      suppliers.forEach((s) => {
        linkSupplierSelect.innerHTML += `<option value="${s.SupplierID}">${
          s.SupplierName
        } - ${s.City || "N/A"}</option>`;
      });
    }
  } catch (error) {
    console.error("Error loading dropdowns:", error);
  }
}

async function loadFilters() {
  try {
    const [categories, products] = await Promise.all([
      fetch("/api/categories").then((r) => r.json()),
      fetch("/api/products/list").then((r) => r.json()),
    ]);

    const categoryFilter = document.getElementById("categoryFilter");
    categoryFilter.innerHTML = '<option value="">By Category</option>';
    categories.forEach((c) => {
      categoryFilter.innerHTML += `<option value="${c.Category}">${c.Category}</option>`;
    });
    
    // Also populate advanced filter category dropdown
    const advancedCategory = document.getElementById("advancedCategory");
    if (advancedCategory) {
      advancedCategory.innerHTML = '<option value="">All Categories</option>';
      categories.forEach((c) => {
        advancedCategory.innerHTML += `<option value="${c.Category}">${c.Category}</option>`;
      });
    }

    const selects = ["compareProduct1", "compareProduct2", "detailProduct"];
    selects.forEach((id) => {
      const select = document.getElementById(id);
      select.innerHTML = '<option value="">Select Product</option>';
      products.forEach((p) => {
        select.innerHTML += `<option value="${p.ProductID}">${p.ProductName} (${p.SKU})</option>`;
      });
    });
  } catch (error) {
    console.error("Error loading filters:", error);
  }
}

// Form submissions
document.getElementById("productForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = {
    productName: document.getElementById("productName").value,
    category: document.getElementById("category").value,
    price: parseFloat(document.getElementById("price").value),
    stockQuantity: parseInt(document.getElementById("stockQuantity").value),
    reorderLevel: document.getElementById("reorderLevel").value
      ? parseInt(document.getElementById("reorderLevel").value)
      : 10,
  };

  try {
    const response = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    alert(`✅ ${result.message}\n🔖 SKU: ${result.sku}`);
    e.target.reset();
    loadDropdowns();
  } catch (error) {
    alert("❌ Error: " + error.message);
  }
});

document
  .getElementById("supplierForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = {
      supplierName: document.getElementById("supplierName").value,
      contactPerson: document.getElementById("contactPerson").value,
      phone: document.getElementById("supplierPhone").value,
      email: document.getElementById("supplierEmail").value,
      address: "",
      city: document.getElementById("city").value,
    };

    try {
      const response = await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      alert("✅ " + result.message);
      e.target.reset();
    } catch (error) {
      alert("❌ Error: " + error.message);
    }
  });

document.getElementById("orderForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = {
    productId: parseInt(document.getElementById("orderProductId").value),
    quantity: parseInt(document.getElementById("orderQuantity").value),
    totalAmount: parseFloat(document.getElementById("orderAmount").value),
    customerName: document.getElementById("customerName").value,
    orderStatus: "Completed",
  };

  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    alert("✅ " + result.message);
    e.target.reset();
    document.getElementById("orderProductSearch").value = "";
    document.getElementById("orderProductId").value = "";
  } catch (error) {
    alert("❌ Error: " + error.message);
  }
});

document
  .getElementById("productSupplierForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = {
      productId: parseInt(document.getElementById("linkProductId").value),
      supplierId: parseInt(document.getElementById("linkSupplierId").value),
      costPerUnit: parseFloat(document.getElementById("costPerUnit").value),
      quantitySupplied: parseInt(
        document.getElementById("quantitySupplied").value
      ),
    };

    try {
      const response = await fetch("/api/product-suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      alert("✅ " + result.message);
      e.target.reset();
      document.getElementById("linkProductSearch").value = "";
      document.getElementById("linkProductId").value = "";
    } catch (error) {
      alert("❌ Error: " + error.message);
    }
  });

document
  .getElementById("adjustmentForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = {
      productId: parseInt(document.getElementById("adjustProductId").value),
      adjustmentType: document.getElementById("adjustmentType").value,
      quantity: parseInt(document.getElementById("adjustQuantity").value),
      reason: document.getElementById("adjustReason").value,
      adjustedBy: document.getElementById("adjustedBy").value,
    };

    try {
      const response = await fetch("/api/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      alert("✅ " + result.message);
      e.target.reset();
      document.getElementById("adjustProductSearch").value = "";
      document.getElementById("adjustProductId").value = "";
    } catch (error) {
      alert("❌ Error: " + error.message);
    }
  });

// Retrieval functions
async function getAllProducts() {
  const response = await fetch("/api/products/all");
  const data = await response.json();
  displayProducts(data, "All Products");
}

async function getByCategory() {
  const category = document.getElementById("categoryFilter").value;
  if (!category) return;
  const response = await fetch(`/api/products/category/${category}`);
  const data = await response.json();
  displayProducts(data, `${category} Products`);
}

async function getLowStock() {
  const response = await fetch("/api/products/low-stock");
  const data = await response.json();
  displayProducts(data, "⚠️ Low Stock Alert");
}

async function getByPriceRange() {
  const min = document.getElementById("minPrice").value || 0;
  const max = document.getElementById("maxPrice").value || 9999;
  const response = await fetch(
    `/api/products/price-range?min=${min}&max=${max}`
  );
  const data = await response.json();
  displayProducts(data, `Products ($${min} - $${max})`);
}

async function getExpiringProducts() {
  const filterValue = document.getElementById("expiryFilter").value;
  let url = "/api/products/expiring";
  let title = "⏰ Expiring Products";
  
  if (filterValue === "custom") {
    const customDate = document.getElementById("customExpiryDate").value;
    if (!customDate) {
      alert("Please select a date");
      return;
    }
    url += `?date=${customDate}`;
    title += ` by ${new Date(customDate).toLocaleDateString()}`;
  } else {
    url += `?days=${filterValue}`;
    title += ` (Next ${filterValue} days)`;
  }
  
  const response = await fetch(url);
  const data = await response.json();
  displayProducts(data, title);
}

async function getAllOrders() {
  const response = await fetch("/api/orders/all");
  const data = await response.json();
  displayOrders(data, "All Orders");
}

async function getAllAdjustments() {
  const response = await fetch("/api/adjustments/all");
  const data = await response.json();
  displayAdjustments(data, "Inventory Adjustments");
}

async function getAllSuppliers() {
  const response = await fetch("/api/suppliers/all");
  const data = await response.json();
  displaySuppliers(data, "All Suppliers");
}

async function getTodayReport() {
  try {
    const response = await fetch("/api/reports/today");
    const data = await response.json();
    displayTodayReport(data);
  } catch (error) {
    alert("Error loading today's report");
  }
}

async function getProductReport() {
  const productId = document.getElementById("detailProduct").value;
  if (!productId) return alert("Please select a product");

  try {
    const response = await fetch(`/api/products/report/${productId}`);
    const data = await response.json();
    displayProductReport(data);
  } catch (error) {
    alert("Error loading product report");
  }
}

async function compareProducts() {
  const id1 = document.getElementById("compareProduct1").value;
  const id2 = document.getElementById("compareProduct2").value;
  if (!id1 || !id2) return alert("Please select both products");

  try {
    const response = await fetch(`/api/products/compare?id1=${id1}&id2=${id2}`);
    const data = await response.json();
    displayComparison(data);
  } catch (error) {
    alert("Error comparing products");
  }
}

// Advanced filter functions
async function applyAdvancedFilters() {
  const category = document.getElementById("advancedCategory").value;
  const minPrice = document.getElementById("advancedMinPrice").value;
  const maxPrice = document.getElementById("advancedMaxPrice").value;
  const stockLevel = document.getElementById("advancedStockLevel").value;
  const expiring = document.getElementById("advancedExpiring").checked;
  
  // Build query parameters
  const params = new URLSearchParams();
  if (category) params.append('category', category);
  if (minPrice) params.append('minPrice', minPrice);
  if (maxPrice) params.append('maxPrice', maxPrice);
  if (stockLevel) params.append('stockLevel', stockLevel);
  if (expiring) params.append('expiring', 'true');
  
  // Build title
  let titleParts = [];
  if (category) titleParts.push(category);
  if (minPrice || maxPrice) {
    const priceRange = `$${minPrice || '0'} - $${maxPrice || '∞'}`;
    titleParts.push(priceRange);
  }
  if (stockLevel) {
    const stockLabels = { low: 'Low Stock', normal: 'Normal Stock', high: 'High Stock' };
    titleParts.push(stockLabels[stockLevel]);
  }
  if (expiring) titleParts.push('Expiring Soon');
  
  const title = titleParts.length > 0 ? `🔍 ${titleParts.join(' • ')}` : '🔍 All Products';
  
  try {
    const response = await fetch(`/api/products/advanced?${params.toString()}`);
    const data = await response.json();
    displayProducts(data, title);
  } catch (error) {
    alert("Error applying filters");
  }
}

function clearAdvancedFilters() {
  document.getElementById("advancedCategory").value = "";
  document.getElementById("advancedMinPrice").value = "";
  document.getElementById("advancedMaxPrice").value = "";
  document.getElementById("advancedStockLevel").value = "";
  document.getElementById("advancedExpiring").checked = false;
}

// Display functions
function displayProducts(data, title) {
  const container = document.getElementById("resultsContainer");
  currentDisplayData = { data, title };
  currentDisplayType = 'products';
  
  if (data.length === 0) {
    container.innerHTML =
      '<p class="text-gray-500 text-center py-8">No products found</p>';
    return;
  }

  let html = `
    <div class="mb-6">
      <h3 class="text-2xl font-bold text-gray-800">${title}</h3>
      <p class="text-gray-500">${data.length} items found</p>
    </div>
  `;

  if (currentViewMode === 'table') {
    html += `
      <div class="overflow-x-auto">
        <table class="w-full border-collapse">
          <thead>
            <tr class="bg-gradient-to-r from-amber-500 to-orange-500 text-white">
              <th class="px-4 py-3 text-left font-semibold">Product</th>
              <th class="px-4 py-3 text-left font-semibold">SKU</th>
              <th class="px-4 py-3 text-left font-semibold">Category</th>
              <th class="px-4 py-3 text-right font-semibold">Price</th>
              <th class="px-4 py-3 text-right font-semibold">Stock</th>
              <th class="px-4 py-3 text-right font-semibold">Reorder Level</th>
              <th class="px-4 py-3 text-left font-semibold">Expiry Date</th>
            </tr>
          </thead>
          <tbody>
    `;
    
    data.forEach((item, index) => {
      const stockClass = item.StockQuantity <= item.ReorderLevel ? "bg-red-50" : (index % 2 === 0 ? "bg-gray-50" : "bg-white");
      html += `
        <tr class="${stockClass} hover:bg-amber-50 transition">
          <td class="px-4 py-3 font-semibold text-gray-800">${item.ProductName}</td>
          <td class="px-4 py-3 text-gray-600 text-sm">${item.SKU}</td>
          <td class="px-4 py-3">
            <span class="inline-flex items-center gap-1">
              ${getCategoryIcon(item.Category)} ${item.Category}
            </span>
          </td>
          <td class="px-4 py-3 text-right font-bold text-green-600">$${parseFloat(item.Price).toFixed(2)}</td>
          <td class="px-4 py-3 text-right font-bold ${item.StockQuantity <= item.ReorderLevel ? "text-red-600" : "text-blue-600"}">${item.StockQuantity}</td>
          <td class="px-4 py-3 text-right text-gray-600">${item.ReorderLevel}</td>
          <td class="px-4 py-3 text-gray-700">${item.ExpiryDate ? new Date(item.ExpiryDate).toLocaleDateString() : "N/A"}</td>
        </tr>
      `;
    });
    
    html += `
          </tbody>
        </table>
      </div>
    `;
  } else {
    // Card view
    html += '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">';
    
    data.forEach((item) => {
      const stockClass =
        item.StockQuantity <= item.ReorderLevel
          ? "bg-red-50 border-red-300"
          : "bg-white";
      html += `
        <div class="${stockClass} border-2 rounded-xl p-4 hover:shadow-lg transition">
          <div class="flex justify-between items-start mb-2">
            <h4 class="font-bold text-lg text-gray-800">${item.ProductName}</h4>
            <span class="text-2xl">${getCategoryIcon(item.Category)}</span>
          </div>
          <p class="text-sm text-gray-500 mb-3">${item.SKU}</p>
          <div class="space-y-2">
            <div class="flex justify-between">
              <span class="text-gray-600">Price:</span>
              <span class="font-bold text-green-600">$${parseFloat(item.Price).toFixed(2)}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-600">Stock:</span>
              <span class="font-bold ${item.StockQuantity <= item.ReorderLevel ? "text-red-600" : "text-blue-600"}">${item.StockQuantity}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-gray-500">Expires:</span>
              <span class="text-gray-700">${item.ExpiryDate ? new Date(item.ExpiryDate).toLocaleDateString() : "N/A"}</span>
            </div>
          </div>
        </div>
      `;
    });
    
    html += "</div>";
  }
  
  container.innerHTML = html;
}

function displayProductReport(data) {
  const container = document.getElementById("resultsContainer");
  const p = data.product;

  let html = `
                <div class="space-y-6">
                    <div class="bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl p-6 text-white">
                        <h3 class="text-3xl font-bold mb-2">${
                          p.ProductName
                        }</h3>
                        <p class="text-blue-100">SKU: ${p.SKU} • ${
    p.Category
  }</p>
                        <div class="grid grid-cols-3 gap-4 mt-6">
                            <div class="bg-white/20 rounded-lg p-4">
                                <p class="text-sm text-blue-100">Price</p>
                                <p class="text-2xl font-bold">${parseFloat(
                                  p.Price
                                ).toFixed(2)}</p>
                            </div>
                            <div class="bg-white/20 rounded-lg p-4">
                                <p class="text-sm text-blue-100">Stock</p>
                                <p class="text-2xl font-bold">${
                                  p.StockQuantity
                                }</p>
                            </div>
                            <div class="bg-white/20 rounded-lg p-4">
                                <p class="text-sm text-blue-100">Reorder at</p>
                                <p class="text-2xl font-bold">${
                                  p.ReorderLevel
                                }</p>
                            </div>
                        </div>
                    </div>

                    ${
                      data.suppliers.length > 0
                        ? `
                    <div class="bg-white rounded-xl p-6 border-2">
                        <h4 class="text-xl font-bold mb-4 text-gray-800">🏢 Suppliers</h4>
                        <div class="space-y-3">
                            ${data.suppliers
                              .map(
                                (s) => `
                                <div class="bg-gray-50 rounded-lg p-4">
                                    <p class="font-semibold">${
                                      s.SupplierName
                                    }</p>
                                    <p class="text-sm text-gray-600">Cost: ${parseFloat(
                                      s.CostPerUnit
                                    ).toFixed(2)} • Last Supply: ${new Date(
                                  s.LastSupplyDate
                                ).toLocaleDateString()}</p>
                                </div>
                            `
                              )
                              .join("")}
                        </div>
                    </div>
                    `
                        : ""
                    }

                    ${
                      data.orders.length > 0
                        ? `
                    <div class="bg-white rounded-xl p-6 border-2">
                        <h4 class="text-xl font-bold mb-4 text-gray-800">📋 Recent Orders</h4>
                        <div class="space-y-2">
                            ${data.orders
                              .slice(0, 5)
                              .map(
                                (o) => `
                                <div class="flex justify-between items-center py-2 border-b">
                                    <span class="text-gray-700">${new Date(
                                      o.OrderDate
                                    ).toLocaleDateString()}</span>
                                    <span class="font-semibold">${
                                      o.Quantity
                                    } units • ${parseFloat(
                                  o.TotalAmount
                                ).toFixed(2)}</span>
                                </div>
                            `
                              )
                              .join("")}
                        </div>
                    </div>
                    `
                        : ""
                    }
                </div>
            `;

  container.innerHTML = html;
}

function displayTodayReport(data) {
  const container = document.getElementById("resultsContainer");

  let html = `
                <div class="space-y-6">
                    <div class="bg-gradient-to-r from-green-500 to-teal-600 rounded-xl p-6 text-white">
                        <h3 class="text-3xl font-bold mb-2">📊 Today's Activity Report</h3>
                        <p class="text-green-100">${new Date().toLocaleDateString(
                          "en-US",
                          {
                            weekday: "long",
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          }
                        )}</p>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div class="bg-white rounded-xl p-6 border-2">
                            <h4 class="text-lg font-bold text-gray-700 mb-4">🛒 Orders (${
                              data.orders.length
                            })</h4>
                            ${
                              data.orders.length > 0
                                ? data.orders
                                    .map(
                                      (o) => `
                                <div class="mb-3 pb-3 border-b">
                                    <p class="font-semibold text-gray-800">${
                                      o.ProductName
                                    }</p>
                                    <p class="text-sm text-gray-600">${
                                      o.Quantity
                                    } units • ${parseFloat(
                                        o.TotalAmount
                                      ).toFixed(2)}</p>
                                </div>
                            `
                                    )
                                    .join("")
                                : '<p class="text-gray-500">No orders today</p>'
                            }
                        </div>

                        <div class="bg-white rounded-xl p-6 border-2">
                            <h4 class="text-lg font-bold text-gray-700 mb-4">📦 Adjustments (${
                              data.adjustments.length
                            })</h4>
                            ${
                              data.adjustments.length > 0
                                ? data.adjustments
                                    .map(
                                      (a) => `
                                <div class="mb-3 pb-3 border-b">
                                    <p class="font-semibold text-gray-800">${a.ProductName}</p>
                                    <p class="text-sm text-gray-600">${a.AdjustmentType} • ${a.Quantity} units</p>
                                </div>
                            `
                                    )
                                    .join("")
                                : '<p class="text-gray-500">No adjustments today</p>'
                            }
                        </div>

                        <div class="bg-white rounded-xl p-6 border-2">
                            <h4 class="text-lg font-bold text-gray-700 mb-4">⚠️ Low Stock (${
                              data.lowStockAlerts.length
                            })</h4>
                            ${
                              data.lowStockAlerts.length > 0
                                ? data.lowStockAlerts
                                    .slice(0, 5)
                                    .map(
                                      (p) => `
                                <div class="mb-3 pb-3 border-b">
                                    <p class="font-semibold text-red-600">${p.ProductName}</p>
                                    <p class="text-sm text-gray-600">Only ${p.StockQuantity} left</p>
                                </div>
                            `
                                    )
                                    .join("")
                                : '<p class="text-gray-500">All stock levels good</p>'
                            }
                        </div>
                    </div>
                </div>
            `;

  container.innerHTML = html;
}

function displayComparison(data) {
  const container = document.getElementById("resultsContainer");
  const p1 = data.product1;
  const p2 = data.product2;

  let html = `
                <div class="space-y-6">
                    <h3 class="text-2xl font-bold text-gray-800 mb-4">⚖️ Product Comparison</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        ${[p1, p2]
                          .map(
                            (p) => `
                            <div class="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-6 border-2">
                                <h4 class="text-2xl font-bold text-gray-800 mb-4">${
                                  p.ProductName
                                }</h4>
                                <div class="space-y-3">
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">SKU:</span>
                                        <span class="font-semibold">${
                                          p.SKU
                                        }</span>
                                    </div>
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">Category:</span>
                                        <span class="font-semibold">${
                                          p.Category
                                        }</span>
                                    </div>
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">Price:</span>
                                        <span class="font-bold text-green-600">${parseFloat(
                                          p.Price
                                        ).toFixed(2)}</span>
                                    </div>
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">Stock:</span>
                                        <span class="font-bold text-blue-600">${
                                          p.StockQuantity
                                        }</span>
                                    </div>
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">Total Orders:</span>
                                        <span class="font-semibold">${
                                          p.TotalOrders || 0
                                        }</span>
                                    </div>
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">Total Sold:</span>
                                        <span class="font-semibold">${
                                          p.TotalSold || 0
                                        } units</span>
                                    </div>
                                </div>
                            </div>
                        `
                          )
                          .join("")}
                    </div>
                </div>
            `;

  container.innerHTML = html;
}

function displayOrders(data, title) {
  const container = document.getElementById("resultsContainer");
  currentDisplayData = { data, title };
  currentDisplayType = 'orders';
  
  if (data.length === 0) {
    container.innerHTML =
      '<p class="text-gray-500 text-center py-8">No orders found</p>';
    return;
  }

  let html = `
    <div class="mb-6">
      <h3 class="text-2xl font-bold text-gray-800">${title}</h3>
      <p class="text-gray-500">${data.length} orders found</p>
    </div>
  `;

  if (currentViewMode === 'table') {
    html += `
      <div class="overflow-x-auto">
        <table class="w-full border-collapse">
          <thead>
            <tr class="bg-gradient-to-r from-blue-500 to-purple-500 text-white">
              <th class="px-4 py-3 text-left font-semibold">Order ID</th>
              <th class="px-4 py-3 text-left font-semibold">Product</th>
              <th class="px-4 py-3 text-left font-semibold">SKU</th>
              <th class="px-4 py-3 text-right font-semibold">Quantity</th>
              <th class="px-4 py-3 text-right font-semibold">Amount</th>
              <th class="px-4 py-3 text-left font-semibold">Customer</th>
              <th class="px-4 py-3 text-left font-semibold">Date</th>
            </tr>
          </thead>
          <tbody>
    `;

    data.forEach((item, index) => {
      const rowClass = index % 2 === 0 ? "bg-gray-50" : "bg-white";
      html += `
        <tr class="${rowClass} hover:bg-blue-50 transition">
          <td class="px-4 py-3 font-semibold text-gray-800">#${item.OrderID}</td>
          <td class="px-4 py-3 font-semibold">${item.ProductName}</td>
          <td class="px-4 py-3 text-sm text-gray-500">${item.SKU}</td>
          <td class="px-4 py-3 text-right font-bold text-blue-600">${item.Quantity}</td>
          <td class="px-4 py-3 text-right font-bold text-green-600">$${parseFloat(item.TotalAmount).toFixed(2)}</td>
          <td class="px-4 py-3 text-gray-700">${item.CustomerName || "N/A"}</td>
          <td class="px-4 py-3 text-sm text-gray-600">${new Date(item.OrderDate).toLocaleDateString()}</td>
        </tr>
      `;
    });

    html += `
          </tbody>
        </table>
      </div>
    `;
  } else {
    // Card view
    html += '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">';
    
    data.forEach((item) => {
      html += `
        <div class="bg-white border-2 rounded-xl p-5 hover:shadow-lg transition">
          <div class="flex justify-between items-start mb-3">
            <div>
              <h4 class="font-bold text-lg text-gray-800">${item.ProductName}</h4>
              <p class="text-sm text-gray-500">${item.SKU}</p>
            </div>
            <span class="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-semibold">#${item.OrderID}</span>
          </div>
          <div class="space-y-2">
            <div class="flex justify-between">
              <span class="text-gray-600">Quantity:</span>
              <span class="font-bold text-blue-600">${item.Quantity} units</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-600">Amount:</span>
              <span class="font-bold text-green-600">$${parseFloat(item.TotalAmount).toFixed(2)}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-gray-600">Customer:</span>
              <span class="text-gray-700">${item.CustomerName || "N/A"}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-gray-500">Date:</span>
              <span class="text-gray-700">${new Date(item.OrderDate).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      `;
    });
    
    html += "</div>";
  }

  container.innerHTML = html;
}

function displayAdjustments(data, title) {
  const container = document.getElementById("resultsContainer");
  currentDisplayData = { data, title };
  currentDisplayType = 'adjustments';
  
  if (data.length === 0) {
    container.innerHTML =
      '<p class="text-gray-500 text-center py-8">No adjustments found</p>';
    return;
  }

  let html = `
    <div class="mb-6">
      <h3 class="text-2xl font-bold text-gray-800">${title}</h3>
      <p class="text-gray-500">${data.length} adjustments found</p>
    </div>
  `;

  if (currentViewMode === 'table') {
    html += `
      <div class="overflow-x-auto">
        <table class="w-full border-collapse">
          <thead>
            <tr class="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
              <th class="px-4 py-3 text-left font-semibold">Product</th>
              <th class="px-4 py-3 text-left font-semibold">SKU</th>
              <th class="px-4 py-3 text-left font-semibold">Type</th>
              <th class="px-4 py-3 text-right font-semibold">Quantity</th>
              <th class="px-4 py-3 text-left font-semibold">Adjusted By</th>
              <th class="px-4 py-3 text-left font-semibold">Reason</th>
              <th class="px-4 py-3 text-left font-semibold">Date</th>
            </tr>
          </thead>
          <tbody>
    `;

    data.forEach((item, index) => {
      const rowClass = index % 2 === 0 ? "bg-gray-50" : "bg-white";
      html += `
        <tr class="${rowClass} hover:bg-purple-50 transition">
          <td class="px-4 py-3 font-semibold text-gray-800">${item.ProductName}</td>
          <td class="px-4 py-3 text-sm text-gray-500">${item.SKU}</td>
          <td class="px-4 py-3">
            <span class="px-3 py-1 rounded-full text-xs font-semibold ${getAdjustmentColor(item.AdjustmentType)}">${item.AdjustmentType}</span>
          </td>
          <td class="px-4 py-3 text-right font-bold text-purple-600">${item.Quantity}</td>
          <td class="px-4 py-3 text-gray-700">${item.AdjustedBy}</td>
          <td class="px-4 py-3 text-sm text-gray-600">${item.Reason || "N/A"}</td>
          <td class="px-4 py-3 text-sm text-gray-600">${new Date(item.AdjustmentDate).toLocaleDateString()}</td>
        </tr>
      `;
    });

    html += `
          </tbody>
        </table>
      </div>
    `;
  } else {
    // Card view
    html += '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">';
    
    data.forEach((item) => {
      html += `
        <div class="bg-purple-50 border-2 border-purple-200 rounded-xl p-4 hover:shadow-lg transition">
          <div class="flex justify-between items-start mb-2">
            <div>
              <h4 class="font-bold text-lg text-gray-800">${item.ProductName}</h4>
              <p class="text-sm text-gray-500">${item.SKU}</p>
            </div>
            <span class="px-3 py-1 rounded-full text-sm font-semibold ${getAdjustmentColor(item.AdjustmentType)}">${item.AdjustmentType}</span>
          </div>
          <div class="mt-3 space-y-2">
            <div class="flex justify-between text-sm">
              <span class="text-gray-600">Quantity:</span>
              <span class="font-bold">${item.Quantity}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-gray-600">By:</span>
              <span>${item.AdjustedBy}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-gray-600">Date:</span>
              <span>${new Date(item.AdjustmentDate).toLocaleDateString()}</span>
            </div>
            ${item.Reason ? `<p class="text-sm text-gray-600 mt-2 italic">"${item.Reason}"</p>` : ""}
          </div>
        </div>
      `;
    });

    html += "</div>";
  }

  container.innerHTML = html;
}

function displaySuppliers(data, title) {
  const container = document.getElementById("resultsContainer");
  currentDisplayData = { data, title };
  currentDisplayType = 'suppliers';
  
  if (data.length === 0) {
    container.innerHTML =
      '<p class="text-gray-500 text-center py-8">No suppliers found</p>';
    return;
  }

  let html = `
    <div class="mb-6">
      <h3 class="text-2xl font-bold text-gray-800">${title}</h3>
      <p class="text-gray-500">${data.length} suppliers found</p>
    </div>
  `;

  if (currentViewMode === 'table') {
    html += `
      <div class="overflow-x-auto">
        <table class="w-full border-collapse">
          <thead>
            <tr class="bg-gradient-to-r from-teal-500 to-green-500 text-white">
              <th class="px-4 py-3 text-left font-semibold">Supplier</th>
              <th class="px-4 py-3 text-left font-semibold">Contact Person</th>
              <th class="px-4 py-3 text-left font-semibold">Phone</th>
              <th class="px-4 py-3 text-left font-semibold">Email</th>
              <th class="px-4 py-3 text-left font-semibold">City</th>
              <th class="px-4 py-3 text-left font-semibold">Products Supplied</th>
            </tr>
          </thead>
          <tbody>
    `;

    data.forEach((item, index) => {
      const rowClass = index % 2 === 0 ? "bg-gray-50" : "bg-white";
      html += `
        <tr class="${rowClass} hover:bg-teal-50 transition">
          <td class="px-4 py-3 font-semibold text-gray-800">${item.SupplierName}</td>
          <td class="px-4 py-3 text-gray-700">${item.ContactPerson || "N/A"}</td>
          <td class="px-4 py-3 text-gray-600">${item.Phone || "N/A"}</td>
          <td class="px-4 py-3 text-sm text-gray-600">${item.Email || "N/A"}</td>
          <td class="px-4 py-3 text-gray-700">${item.City || "N/A"}</td>
          <td class="px-4 py-3">
            ${item.ProductsSupplied 
              ? `<span class="text-sm text-gray-700">${item.ProductsSupplied}</span>
                 <span class="ml-2 bg-teal-100 text-teal-800 px-2 py-1 rounded-full text-xs font-semibold">${item.ProductCount} products</span>`
              : '<span class="text-gray-400 text-sm">No products linked</span>'}
          </td>
        </tr>
      `;
    });

    html += `
          </tbody>
        </table>
      </div>
    `;
  } else {
    // Card view
    html += '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">';
    
    data.forEach((item) => {
      html += `
        <div class="bg-white border-2 rounded-xl p-5 hover:shadow-lg transition">
          <div class="flex items-start gap-3 mb-3">
            <div class="w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center text-2xl">🏢</div>
            <div class="flex-1">
              <h4 class="font-bold text-lg text-gray-800">${item.SupplierName}</h4>
              <p class="text-sm text-gray-500">${item.City || "N/A"}</p>
            </div>
          </div>
          <div class="space-y-2 text-sm mb-3">
            <p class="text-gray-600">� ${item.ContactPerson || "N/A"}</p>
            <p class="text-gray-600">📞 ${item.Phone || "N/A"}</p>
            <p class="text-gray-600">📧 ${item.Email || "N/A"}</p>
          </div>
          ${item.ProductsSupplied 
            ? `<div class="mt-3 pt-3 border-t-2 border-gray-100">
                <p class="text-xs font-semibold text-gray-500 mb-2">📦 Products Supplied (${item.ProductCount}):</p>
                <p class="text-sm text-gray-700 bg-teal-50 rounded-lg p-2">${item.ProductsSupplied}</p>
               </div>`
            : '<div class="mt-3 pt-3 border-t-2 border-gray-100"><p class="text-xs text-gray-400 italic">No products linked yet</p></div>'}
        </div>
      `;
    });

    html += "</div>";
  }

  container.innerHTML = html;
}

function getCategoryIcon(category) {
  const icons = {
    Coffee: "☕",
    Tea: "🍵",
    Pastry: "🥐",
    Sandwich: "🥪",
    Beverage: "🥤",
  };
  return icons[category] || "📦";
}

function getAdjustmentColor(type) {
  const colors = {
    Damaged: "bg-red-100 text-red-800",
    Expired: "bg-orange-100 text-orange-800",
    Lost: "bg-gray-100 text-gray-800",
    Recount: "bg-blue-100 text-blue-800",
    Return: "bg-green-100 text-green-800",
  };
  return colors[type] || "bg-gray-100 text-gray-800";
}

function printReport() {
  window.print();
}

// Toggle between card and table view
function toggleView() {
  currentViewMode = currentViewMode === 'card' ? 'table' : 'card';
  const btn = document.getElementById('toggleViewBtn');
  
  if (currentViewMode === 'table') {
    btn.innerHTML = '🎴 Card View';
    btn.classList.remove('bg-indigo-100', 'text-indigo-700');
    btn.classList.add('bg-amber-100', 'text-amber-700');
  } else {
    btn.innerHTML = '📋 Table View';
    btn.classList.remove('bg-amber-100', 'text-amber-700');
    btn.classList.add('bg-indigo-100', 'text-indigo-700');
  }
  
  // Re-render current data with new view mode
  if (currentDisplayData && currentDisplayType) {
    switch(currentDisplayType) {
      case 'products':
        displayProducts(currentDisplayData.data, currentDisplayData.title);
        break;
      case 'orders':
        displayOrders(currentDisplayData.data, currentDisplayData.title);
        break;
      case 'adjustments':
        displayAdjustments(currentDisplayData.data, currentDisplayData.title);
        break;
      case 'suppliers':
        displaySuppliers(currentDisplayData.data, currentDisplayData.title);
        break;
    }
  }
}
