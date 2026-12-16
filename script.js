let currentUser = null;
let medicines = [];
let billItems = [];
let saleCompleted = false;

// USER DATA KEY
function medicineStorageKey() {
    return "medicines_" + currentUser;
}

// SAVE MEDICINES
function saveMedicines() {
    if (!currentUser) return;

    localStorage.setItem(
        medicineStorageKey(),
        JSON.stringify(medicines)
    );
}

// LOAD MEDICINES
function loadMedicines() {
    medicines = JSON.parse(
        localStorage.getItem(medicineStorageKey()) || "[]"
    );
}

// AUTH PAGE
function showAuth(mode) {
    let title = document.getElementById("authTitle");
    let button = document.getElementById("authButton");
    let password = document.getElementById("password");

    document.getElementById("authMessage").innerText = "";

    if (mode === "signup") {
        title.innerText = "Create Account";
        button.innerText = "Sign Up";
        password.autocomplete = "new-password";
    } else {
        title.innerText = "Welcome Back";
        button.innerText = "Sign In";
        password.autocomplete = "current-password";
    }

    document.getElementById("authForm").dataset.mode = mode;
}

// SIGN UP
function signUp() {
    let email = document.getElementById("email").value.trim().toLowerCase();
    let password = document.getElementById("password").value;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alert("Please enter a valid email address!");
        return;
    }

    if (password.length < 6) {
        alert("Password must contain at least 6 characters!");
        return;
    }

    let users = JSON.parse(localStorage.getItem("users") || "[]");

    if (users.some(user => user.email === email)) {
        alert("Account already exists. Please Sign In.");
        showAuth("signin");
        return;
    }

    users.push({
        email: email,
        password: password
    });

    localStorage.setItem("users", JSON.stringify(users));

    alert("Account created successfully! Please Sign In.");

    document.getElementById("password").value = "";
    showAuth("signin");
}

// SIGN IN
function signIn() {
    let email = document.getElementById("email").value.trim().toLowerCase();
    let password = document.getElementById("password").value;

    let users = JSON.parse(localStorage.getItem("users") || "[]");

    let user = users.find(
        item => item.email === email && item.password === password
    );

    if (!user) {
        alert("Incorrect email or password!");
        return;
    }

    currentUser = user.email;
    loadMedicines();

    billItems = [];
    saleCompleted = false;

    document.getElementById("loginPage").hidden = true;
    document.getElementById("app").hidden = false;
    document.getElementById("loggedInEmail").innerText = currentUser;

    document.getElementById("customerName").value = "";

    refreshAll();
    showSection("dashboardSection");
}

// AUTH FORM SUBMIT
document.getElementById("authForm").addEventListener("submit", function(event) {
    event.preventDefault();

    if (this.dataset.mode === "signup") {
        signUp();
    } else {
        signIn();
    }
});

// LOGOUT
function logout() {
    currentUser = null;
    medicines = [];
    billItems = [];
    saleCompleted = false;

    document.getElementById("app").hidden = true;
    document.getElementById("loginPage").hidden = false;

    document.getElementById("email").value = "";
    document.getElementById("password").value = "";

    showAuth("signin");
}

// NAVIGATION
function showSection(sectionId) {
    document.querySelectorAll(".page-section").forEach(section => {
        section.hidden = true;
    });

    document.getElementById(sectionId).hidden = false;

    if (sectionId === "billingSection") {
        updateMedicineOptions();
        displayBill();
    }
}

// DATE VALIDATION
function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    let date = new Date(value + "T00:00:00");

    return !isNaN(date.getTime()) &&
        date.getFullYear() === Number(value.slice(0, 4)) &&
        date.getMonth() + 1 === Number(value.slice(5, 7)) &&
        date.getDate() === Number(value.slice(8, 10));
}

function getTodayString() {
    let today = new Date();

    return [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");
}

// EXPIRY STATUS
function getExpiryStatus(expiry) {
    let today = new Date(getTodayString() + "T00:00:00");
    let expiryDate = new Date(expiry + "T00:00:00");

    let days = Math.ceil((expiryDate - today) / 86400000);

    if (days < 0) return "Expired";
    if (days <= 30) return "Expiring Soon";

    return "Safe";
}

// ADD MEDICINE
function addMedicine() {
    let name = prompt("Medicine Name:");
    if (name === null || !name.trim()) return;

    let priceInput = prompt("Medicine Price:");
    if (priceInput === null) return;

    let quantityInput = prompt("Medicine Quantity:");
    if (quantityInput === null) return;

    let expiry = prompt("Expiry Date (YYYY-MM-DD):");
    if (expiry === null) return;

    let price = Number(priceInput);
    let quantity = Number(quantityInput);

    if (
        !Number.isFinite(price) || price <= 0 ||
        !Number.isInteger(quantity) || quantity <= 0 ||
        !isValidDate(expiry)
    ) {
        alert("Invalid details! Please enter correct values.");
        return;
    }

    medicines.push({
        id: Date.now() + "-" + Math.random().toString(36).slice(2),
        name: name.trim(),
        price: price,
        quantity: quantity,
        expiry: expiry
    });

    saveMedicines();
    refreshAll();

    alert("Medicine Added Successfully!");
}

// EDIT MEDICINE
function editMedicine(index) {
    let medicine = medicines[index];
    if (!medicine) return;

    let name = prompt("Medicine Name:", medicine.name);
    if (name === null || !name.trim()) return;

    let priceInput = prompt("Medicine Price:", medicine.price);
    if (priceInput === null) return;

    let quantityInput = prompt("Medicine Quantity:", medicine.quantity);
    if (quantityInput === null) return;

    let expiry = prompt("Expiry Date (YYYY-MM-DD):", medicine.expiry);
    if (expiry === null) return;

    let price = Number(priceInput);
    let quantity = Number(quantityInput);

    if (
        !Number.isFinite(price) || price <= 0 ||
        !Number.isInteger(quantity) || quantity <= 0 ||
        !isValidDate(expiry)
    ) {
        alert("Invalid details!");
        return;
    }

    medicine.name = name.trim();
    medicine.price = price;
    medicine.quantity = quantity;
    medicine.expiry = expiry;

    saveMedicines();
    refreshAll();

    alert("Medicine Updated!");
}

// DELETE MEDICINE
function deleteMedicine(index) {
    let medicine = medicines[index];
    if (!medicine) return;

    if (billItems.some(item => item.medicineId === medicine.id)) {
        alert("This medicine is in the current bill. Remove it from the bill first.");
        return;
    }

    if (confirm("Delete " + medicine.name + "?")) {
        medicines.splice(index, 1);

        saveMedicines();
        refreshAll();
    }
}

// DISPLAY MEDICINES
function displayMedicines() {
    let table = document.getElementById("medicineList");
    if (!table) return;

    let search = document.getElementById("searchMedicine").value.toLowerCase();

    table.innerHTML = "";

    medicines.forEach((medicine, index) => {
        if (!medicine.name.toLowerCase().includes(search)) return;

        let row = table.insertRow();

        row.insertCell(0).innerText = medicine.name;
        row.insertCell(1).innerText = "₹" + medicine.price;
        row.insertCell(2).innerText = medicine.quantity;
        row.insertCell(3).innerText = medicine.expiry;

        let statusCell = row.insertCell(4);

        if (medicine.quantity <= 10) {
            statusCell.innerText = "Low Stock";
            statusCell.style.color = "red";
        } else {
            statusCell.innerText = "Available";
            statusCell.style.color = "green";
        }

        let action = row.insertCell(5);

        let editBtn = document.createElement("button");
        editBtn.innerText = "Edit";
        editBtn.onclick = () => editMedicine(index);
        action.appendChild(editBtn);

        let deleteBtn = document.createElement("button");
        deleteBtn.innerText = "Delete";
        deleteBtn.onclick = () => deleteMedicine(index);
        action.appendChild(deleteBtn);
    });
}

// DASHBOARD
function updateDashboard() {
    document.getElementById("totalMedicines").innerText = medicines.length;

    document.getElementById("totalStock").innerText =
        medicines.reduce((sum, medicine) => sum + medicine.quantity, 0);

    document.getElementById("expiredMedicines").innerText =
        medicines.filter(m => getExpiryStatus(m.expiry) === "Expired").length;

    document.getElementById("lowStockCount").innerText =
        medicines.filter(m => m.quantity <= 10).length;

    let lowStockList = document.getElementById("lowStockList");
    lowStockList.innerHTML = "";

    let lowStock = medicines.filter(m => m.quantity <= 10);

    if (lowStock.length === 0) {
        lowStockList.innerText = "No low stock medicines.";
    } else {
        lowStock.forEach(m => {
            let item = document.createElement("div");
            item.className = "alert-item";
            item.innerText = m.name + " - Only " + m.quantity + " left";
            lowStockList.appendChild(item);
        });
    }

    let expirySummary = document.getElementById("expirySummary");
    expirySummary.innerHTML = "";

    let alerts = medicines.filter(m => getExpiryStatus(m.expiry) !== "Safe");

    if (alerts.length === 0) {
        expirySummary.innerText = "No expiry alerts.";
    } else {
        alerts.forEach(m => {
            let item = document.createElement("div");
            item.className = "alert-item";
            item.innerText = m.name + " - " + getExpiryStatus(m.expiry);
            expirySummary.appendChild(item);
        });
    }
}

// EXPIRY ALERT TABLE
function displayExpiryAlerts() {
    let table = document.getElementById("expiryList");
    table.innerHTML = "";

    let alerts = medicines.filter(m => getExpiryStatus(m.expiry) !== "Safe");

    if (alerts.length === 0) {
        let row = table.insertRow();
        let cell = row.insertCell(0);
        cell.colSpan = 4;
        cell.innerText = "No expiry alerts.";
        return;
    }

    alerts.forEach(m => {
        let row = table.insertRow();

        row.insertCell(0).innerText = m.name;
        row.insertCell(1).innerText = m.quantity;
        row.insertCell(2).innerText = m.expiry;

        let status = row.insertCell(3);
        status.innerText = getExpiryStatus(m.expiry);
        status.style.color =
            getExpiryStatus(m.expiry) === "Expired" ? "red" : "orange";
    });
}

// BILLING OPTIONS
function updateMedicineOptions() {
    let select = document.getElementById("billMedicine");
    let previousValue = select.value;

    select.innerHTML = '<option value="">Select Medicine</option>';

    medicines.forEach(medicine => {
        if (
            medicine.quantity > 0 &&
            getExpiryStatus(medicine.expiry) !== "Expired"
        ) {
            let option = document.createElement("option");
            option.value = medicine.id;
            option.textContent =
                medicine.name + " - ₹" + medicine.price +
                " (Stock: " + medicine.quantity + ")";

            select.appendChild(option);
        }
    });

    select.value = previousValue;
}

// ADD TO BILL
function addToBill() {
    let medicineId = document.getElementById("billMedicine").value;
    let quantity = Number(document.getElementById("billQuantity").value);

    if (!medicineId || !Number.isInteger(quantity) || quantity <= 0) {
        alert("Please select medicine and valid quantity.");
        return;
    }

    let medicine = medicines.find(m => m.id === medicineId);

    if (!medicine || getExpiryStatus(medicine.expiry) === "Expired") {
        alert("This medicine cannot be sold.");
        return;
    }

    let existing = billItems.find(item => item.medicineId === medicineId);

    let alreadyAdded = existing ? existing.quantity : 0;

    if (alreadyAdded + quantity > medicine.quantity) {
        alert("Not enough stock available!");
        return;
    }

    if (existing) {
        existing.quantity += quantity;
    } else {
        billItems.push({
            medicineId: medicine.id,
            name: medicine.name,
            price: medicine.price,
            quantity: quantity
        });
    }

    saleCompleted = false;

    displayBill();
    document.getElementById("billQuantity").value = 1;
}

// DISPLAY BILL
function displayBill() {
    let table = document.getElementById("billList");
    table.innerHTML = "";

    billItems.forEach((item, index) => {
        let row = table.insertRow();

        row.insertCell(0).innerText = item.name;
        row.insertCell(1).innerText = "₹" + item.price;
        row.insertCell(2).innerText = item.quantity;
        row.insertCell(3).innerText =
            "₹" + (item.price * item.quantity).toFixed(2);

        let action = row.insertCell(4);

        let removeBtn = document.createElement("button");
        removeBtn.innerText = "Remove";

        removeBtn.onclick = () => {
            billItems.splice(index, 1);
            saleCompleted = false;
            displayBill();
        };

        action.appendChild(removeBtn);
    });

    let total = billItems.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    document.getElementById("grandTotal").innerText = total.toFixed(2);
}

// COMPLETE SALE
function checkout() {
    if (billItems.length === 0) {
        alert("Please add medicines to the bill.");
        return;
    }

    if (saleCompleted) {
        alert("Sale already completed. Click New Bill to continue.");
        return;
    }

    let customer = document.getElementById("customerName").value.trim();

    if (!customer) {
        alert("Please enter customer name.");
        return;
    }

    for (let item of billItems) {
        let medicine = medicines.find(m => m.id === item.medicineId);

        if (
            !medicine ||
            medicine.quantity < item.quantity ||
            getExpiryStatus(medicine.expiry) === "Expired"
        ) {
            alert("Stock changed or medicine expired. Please check the bill.");
            return;
        }
    }

    billItems.forEach(item => {
        let medicine = medicines.find(m => m.id === item.medicineId);
        medicine.quantity -= item.quantity;
    });

    saveMedicines();
    saleCompleted = true;

    refreshAll();

    alert("Sale completed successfully! You can print the bill.");
}

// PRINT BILL
function printBill() {
    if (billItems.length === 0 || !saleCompleted) {
        alert("Please complete a sale before printing.");
        return;
    }

    let customer = document.getElementById("customerName").value.trim();

    let printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups to print the bill.");
        return;
    }

    let rows = billItems.map(item => `
        <tr>
            <td>${escapeHTML(item.name)}</td>
            <td>₹${item.price.toFixed(2)}</td>
            <td>${item.quantity}</td>
            <td>₹${(item.price * item.quantity).toFixed(2)}</td>
        </tr>
    `).join("");

    let total = billItems.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    );

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>MediStock Bill</title>
            <style>
                body { font-family: Arial; padding: 25px; }
                h1, p { text-align: center; }
                table { width: 100%; border-collapse: collapse; }
                th, td { border: 1px solid #777; padding: 10px; }
                .total { text-align: right; margin-top: 20px; }
            </style>
        </head>
        <body>
            <h1>MediStock</h1>
            <p>Medical Store Bill</p>
            <p>Customer: ${escapeHTML(customer)}</p>
            <p>Date: ${new Date().toLocaleString("en-IN")}</p>

            <table>
                <thead>
                    <tr>
                        <th>Medicine</th>
                        <th>Price</th>
                        <th>Quantity</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>

            <h2 class="total">Grand Total: ₹${total.toFixed(2)}</h2>
            <p>Thank you for shopping!</p>

            <script>
                window.onload = function() {
                    window.print();
                };
            <\/script>
        </body>
        </html>
    `);

    printWindow.document.close();
}

// ESCAPE TEXT FOR PRINT
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// NEW BILL
function newBill() {
    billItems = [];
    saleCompleted = false;

    document.getElementById("customerName").value = "";
    document.getElementById("billQuantity").value = 1;

    displayBill();
}

// REFRESH DATA
function refreshAll() {
    displayMedicines();
    updateDashboard();
    displayExpiryAlerts();
    updateMedicineOptions();
    displayBill();
}

// INITIAL PAGE
showAuth("signup");