 // Tab switching
        function showTab(tab) {
            const insertSection = document.getElementById('insertSection');
            const retrieveSection = document.getElementById('retrieveSection');
            const insertTab = document.getElementById('insertTab');
            const retrieveTab = document.getElementById('retrieveTab');

            if (tab === 'insert') {
                insertSection.classList.remove('hidden');
                retrieveSection.classList.add('hidden');
                insertTab.classList.add('bg-amber-600', 'text-white');
                insertTab.classList.remove('bg-gray-300', 'text-gray-700');
                retrieveTab.classList.add('bg-gray-300', 'text-gray-700');
                retrieveTab.classList.remove('bg-amber-600', 'text-white');
                loadProductsList();
            } else {
                insertSection.classList.add('hidden');
                retrieveSection.classList.remove('hidden');
                retrieveTab.classList.add('bg-amber-600', 'text-white');
                retrieveTab.classList.remove('bg-gray-300', 'text-gray-700');
                insertTab.classList.add('bg-gray-300', 'text-gray-700');
                insertTab.classList.remove('bg-amber-600', 'text-white');
                loadCategories();
                loadProductsForFilter();
            }
        }

        // Load products list for supplier form
        async function loadProductsList() {
            try {
                const response = await fetch('/api/products/list');
                const products = await response.json();
                const select = document.getElementById('supplierProductId');
                select.innerHTML = '<option value="">Choose a product...</option>';
                products.forEach(product => {
                    select.innerHTML += `<option value="${product.ProductID}">${product.ProductName} (${product.Category})</option>`;
                });
            } catch (error) {
                console.error('Error loading products:', error);
            }
        }

        // Add Product
        document.getElementById('productForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const data = {
                productName: document.getElementById('productName').value,
                category: document.getElementById('category').value,
                price: parseFloat(document.getElementById('price').value),
                stockQuantity: parseInt(document.getElementById('stockQuantity').value)
            };

            try {
                const response = await fetch('/api/products', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                const result = await response.json();
                alert(result.message || 'Product added successfully!');
                e.target.reset();
                loadProductsList();
            } catch (error) {
                alert('Error: ' + error.message);
            }
        });

        // Add Supplier
        document.getElementById('supplierForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const data = {
                productId: parseInt(document.getElementById('supplierProductId').value),
                supplierName: document.getElementById('supplierName').value,
                contactPerson: document.getElementById('contactPerson').value,
                phone: document.getElementById('phone').value,
                email: document.getElementById('email').value,
                quantitySupplied: parseInt(document.getElementById('quantitySupplied').value),
                costPerUnit: parseFloat(document.getElementById('costPerUnit').value)
            };

            try {
                const response = await fetch('/api/suppliers', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                const result = await response.json();
                alert(result.message || 'Supplier added successfully!');
                e.target.reset();
            } catch (error) {
                alert('Error: ' + error.message);
            }
        });

        // Load categories for filter
        async function loadCategories() {
            try {
                const response = await fetch('/api/categories');
                const categories = await response.json();
                const select = document.getElementById('categorySelect');
                select.innerHTML = '<option value="">Select Category</option>';
                categories.forEach(cat => {
                    select.innerHTML += `<option value="${cat.Category}">${cat.Category}</option>`;
                });
            } catch (error) {
                console.error('Error loading categories:', error);
            }
        }

        // Load products for supplier filter
        async function loadProductsForFilter() {
            try {
                const response = await fetch('/api/products/list');
                const products = await response.json();
                const select = document.getElementById('supplierProductSelect');
                select.innerHTML = '<option value="">Select Product</option>';
                products.forEach(product => {
                    select.innerHTML += `<option value="${product.ProductID}">${product.ProductName} (${product.Category})</option>`;
                });
            } catch (error) {
                console.error('Error loading products:', error);
            }
        }

        // Show filter sections
        function showCategoryFilter() {
            hideAllFilters();
            document.getElementById('filterSection').classList.remove('hidden');
            document.getElementById('categoryFilter').classList.remove('hidden');
        }

        function showPriceRange() {
            hideAllFilters();
            document.getElementById('filterSection').classList.remove('hidden');
            document.getElementById('priceRangeFilter').classList.remove('hidden');
        }

        function showSupplierByProduct() {
            hideAllFilters();
            document.getElementById('filterSection').classList.remove('hidden');
            document.getElementById('supplierProductFilter').classList.remove('hidden');
        }

        function hideAllFilters() {
            document.getElementById('categoryFilter').classList.add('hidden');
            document.getElementById('priceRangeFilter').classList.add('hidden');
            document.getElementById('supplierProductFilter').classList.add('hidden');
        }

        // Retrieval functions
        async function getAllProducts() {
            hideAllFilters();
            document.getElementById('filterSection').classList.add('hidden');
            const response = await fetch('/api/products/all');
            const data = await response.json();
            displayProducts(data, 'All Products');
        }

        async function getByCategory() {
            const category = document.getElementById('categorySelect').value;
            if (!category) return alert('Please select a category');
            const response = await fetch(`/api/products/category/${category}`);
            const data = await response.json();
            displayProducts(data, `Products in ${category}`);
        }

        async function getLowStock() {
            hideAllFilters();
            document.getElementById('filterSection').classList.add('hidden');
            const response = await fetch('/api/products/low-stock');
            const data = await response.json();
            displayProducts(data, 'Low Stock Products (< 20)');
        }

        async function getByPriceRange() {
            const min = document.getElementById('minPrice').value || 0;
            const max = document.getElementById('maxPrice').value || 9999;
            const response = await fetch(`/api/products/price-range?min=${min}&max=${max}`);
            const data = await response.json();
            displayProducts(data, `Products ($${min} - $${max})`);
        }

        async function getAllSuppliers() {
            hideAllFilters();
            document.getElementById('filterSection').classList.add('hidden');
            const response = await fetch('/api/suppliers/all');
            const data = await response.json();
            displaySuppliers(data, 'All Suppliers');
        }

        async function getSuppliersByProduct() {
            const productId = document.getElementById('supplierProductSelect').value;
            if (!productId) return alert('Please select a product');
            const response = await fetch(`/api/suppliers/product/${productId}`);
            const data = await response.json();
            const productName = document.getElementById('supplierProductSelect').selectedOptions[0].text;
            displaySuppliers(data, `Suppliers for ${productName}`);
        }

        // Display functions
        function displayProducts(data, title) {
            const container = document.getElementById('resultsContainer');
            if (data.length === 0) {
                container.innerHTML = '<p class="text-gray-500 text-center py-8">No products found</p>';
                return;
            }

            let html = `<h3 class="text-xl font-bold mb-4">${title}</h3>
                <table class="w-full text-left">
                    <thead class="bg-gray-100">
                        <tr>
                            <th class="px-4 py-2">ID</th>
                            <th class="px-4 py-2">Name</th>
                            <th class="px-4 py-2">Category</th>
                            <th class="px-4 py-2">Price</th>
                            <th class="px-4 py-2">Stock</th>
                            <th class="px-4 py-2">Created</th>
                        </tr>
                    </thead>
                    <tbody>`;

            data.forEach(item => {
                html += `<tr class="border-b hover:bg-gray-50">
                    <td class="px-4 py-2">${item.ProductID}</td>
                    <td class="px-4 py-2">${item.ProductName}</td>
                    <td class="px-4 py-2">${item.Category}</td>
                    <td class="px-4 py-2">Rs.${parseFloat(item.Price).toFixed(2)}</td>
                    <td class="px-4 py-2">${item.StockQuantity}</td>
                    <td class="px-4 py-2">${new Date(item.CreatedDate).toLocaleDateString()}</td>
                </tr>`;
            });

            html += '</tbody></table>';
            container.innerHTML = html;
        }

        function displaySuppliers(data, title) {
            const container = document.getElementById('resultsContainer');
            if (data.length === 0) {
                container.innerHTML = '<p class="text-gray-500 text-center py-8">No suppliers found</p>';
                return;
            }

            let html = `<h3 class="text-xl font-bold mb-4">${title}</h3>
                <table class="w-full text-left">
                    <thead class="bg-gray-100">
                        <tr>
                            <th class="px-4 py-2">ID</th>
                            <th class="px-4 py-2">Supplier</th>
                            <th class="px-4 py-2">Product</th>
                            <th class="px-4 py-2">Category</th>
                            <th class="px-4 py-2">Contact</th>
                            <th class="px-4 py-2">Phone</th>
                            <th class="px-4 py-2">Qty Supplied</th>
                            <th class="px-4 py-2">Cost/Unit</th>
                            <th class="px-4 py-2">Supply Date</th>
                        </tr>
                    </thead>
                    <tbody>`;

            data.forEach(item => {
                html += `<tr class="border-b hover:bg-gray-50">
                    <td class="px-4 py-2">${item.SupplierID}</td>
                    <td class="px-4 py-2">${item.SupplierName}</td>
                    <td class="px-4 py-2">${item.ProductName}</td>
                    <td class="px-4 py-2">${item.Category}</td>
                    <td class="px-4 py-2">${item.ContactPerson || 'N/A'}</td>
                    <td class="px-4 py-2">${item.Phone || 'N/A'}</td>
                    <td class="px-4 py-2">${item.QuantitySupplied}</td>
                    <td class="px-4 py-2">${parseFloat(item.CostPerUnit).toFixed(2)}</td>
                    <td class="px-4 py-2">${new Date(item.SupplyDate).toLocaleDateString()}</td>
                </tr>`;
            });

            html += '</tbody></table>';
            container.innerHTML = html;
        }

        // Initialize on load
        loadProductsList();