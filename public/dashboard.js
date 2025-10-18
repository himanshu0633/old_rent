document.addEventListener('DOMContentLoaded', function() {
    // Initialize Charts
    initCharts();
    
    // Table Sorting
    setupTableSorting();
    
    // Pagination
    setupPagination();
    
    // Export Functionality
    setupExportButtons();
    
    // Search Clear Button
    const clearBtn = document.querySelector('.clear-btn');
    if (clearBtn) {
        clearBtn.addEventListener('click', function() {
            document.querySelector('.search-input').value = '';
        });
    }

    // Setup user actions like messaging or banning
    setupUserActions();
});

function initCharts() {
    const topCities = JSON.parse('<%- JSON.stringify(topCities) %>');
    const topLocations = JSON.parse('<%- JSON.stringify(topLocations) %>');
    
    const citiesLabels = topCities.map(city => city._id || 'Unknown');
    const citiesData = topCities.map(city => city.count);
    
    const locationsLabels = topLocations.map(loc => loc._id || 'Unknown');
    const locationsData = topLocations.map(loc => loc.count);
    
    const citiesCtx = document.getElementById('citiesChart').getContext('2d');
    new Chart(citiesCtx, {
        type: 'bar',
        data: {
            labels: citiesLabels,
            datasets: [{
                label: 'Listings',
                data: citiesData,
                backgroundColor: 'rgba(74, 107, 255, 0.7)',
                borderColor: 'rgba(74, 107, 255, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });

    const locationsCtx = document.getElementById('locationsChart').getContext('2d');
    new Chart(locationsCtx, {
        type: 'bar',
        data: {
            labels: locationsLabels,
            datasets: [{
                label: 'Listings',
                data: locationsData,
                backgroundColor: 'rgba(40, 167, 69, 0.7)',
                borderColor: 'rgba(40, 167, 69, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        precision: 0
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

function setupTableSorting() {
    document.querySelectorAll('.user-table th[data-sort]').forEach(header => {
        header.addEventListener('click', () => {
            const table = header.closest('table');
            const columnIndex = Array.from(header.parentNode.children).indexOf(header);
            const isAscending = header.classList.contains('asc');
            const sortKey = header.getAttribute('data-sort');
            
            // Reset all sort icons
            table.querySelectorAll('.sort-icon').forEach(icon => {
                icon.className = 'sort-icon fas fa-sort';
            });
            
            // Set new sort icon
            const sortIcon = header.querySelector('.sort-icon');
            sortIcon.className = isAscending ? 
                'sort-icon fas fa-sort-down' : 
                'sort-icon fas fa-sort-up';
            
            // Toggle sort direction
            header.classList.toggle('asc', !isAscending);
            
            // Sort rows
            const tbody = table.querySelector('tbody');
            const rows = Array.from(tbody.querySelectorAll('tr'));
            
            rows.sort((a, b) => {
                const aCell = a.children[columnIndex];
                const bCell = b.children[columnIndex];
                
                let aValue, bValue;
                
                // Special handling for status columns
                if (sortKey === 'booking' || sortKey === 'contact') {
                    aValue = aCell.textContent.includes('✅') ? 1 : 0;
                    bValue = bCell.textContent.includes('✅') ? 1 : 0;
                } else {
                    aValue = aCell.textContent.trim().toLowerCase();
                    bValue = bCell.textContent.trim().toLowerCase();
                }
                
                if (aValue < bValue) return isAscending ? 1 : -1;
                if (aValue > bValue) return isAscending ? -1 : 1;
                return 0;
            });
            
            // Reattach sorted rows
            rows.forEach(row => tbody.appendChild(row));
        });
    });
}

function setupPagination() {
    const rowsPerPage = 10;
    const allUsersTable = document.querySelector('.all-users tbody');
    if (!allUsersTable) return;
    
    const rows = Array.from(allUsersTable.querySelectorAll('tr'));
    const totalPages = Math.ceil(rows.length / rowsPerPage);
    const pageInfo = document.querySelector('.page-info');
    const prevBtn = document.getElementById('prevPage');
    const nextBtn = document.getElementById('nextPage');
    
    let currentPage = 1;
    
    function updatePagination() {
        // Update page info
        pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
        
        // Update button states
        prevBtn.disabled = currentPage === 1;
        nextBtn.disabled = currentPage === totalPages;
        
        // Show/hide rows
        rows.forEach((row, index) => {
            const startIdx = (currentPage - 1) * rowsPerPage;
            const endIdx = startIdx + rowsPerPage;
            
            if (index >= startIdx && index < endIdx) {
                row.style.display = '';
            } else {
                row.style.display = 'none';
            }
        });
    }
    
    prevBtn.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            updatePagination();
        }
    });
    
    nextBtn.addEventListener('click', () => {
        if (currentPage < totalPages) {
            currentPage++;
            updatePagination();
        }
    });
    
    // Initialize
    updatePagination();
}

function setupExportButtons() {
    document.querySelectorAll('.export-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const tableType = this.getAttribute('data-table');
            const table = tableType === 'searchResults' ? 
                document.querySelector('.search-results') : 
                document.querySelector('.all-users');
                
            exportToCSV(table, `${tableType}-${new Date().toISOString().slice(0, 10)}.csv`);
        });
    });
}

function exportToCSV(table, filename) {
    const rows = table.querySelectorAll('tr');
    const csv = [];
    
    // Process headers
    const headers = [];
    table.querySelectorAll('th').forEach(th => {
        // Exclude action columns
        if (!th.querySelector('.action-btn')) {
            headers.push(th.textContent.replace(/\n/g, '').trim());
        }
    });
    csv.push(headers.join(','));
    
    // Process data rows
    rows.forEach(row => {
        if (row.querySelector('th')) return; // Skip header row
        
        const rowData = [];
        row.querySelectorAll('td').forEach((td, index) => {
            // Exclude action columns
            if (!td.querySelector('.action-btn')) {
                let cellContent = td.textContent.replace(/\n/g, '').trim();
                
                // Handle special cases (links, etc.)
                if (td.querySelector('a[href^="tel:"]')) {
                    cellContent = td.querySelector('a').textContent.trim();
                } else if (td.querySelector('a[href^="https://wa.me/"]')) {
                    cellContent = td.querySelector('a').textContent.trim();
                }
                
                // Escape commas in content
                if (cellContent.includes(',')) {
                    cellContent = `"${cellContent}"`;
                }
                
                rowData.push(cellContent);
            }
        });
        csv.push(rowData.join(','));
    });
    
    // Create download link
    const csvContent = csv.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function setupUserActions() {
    const modal = document.getElementById('actionModal');
    const modalTitle = document.getElementById('modalTitle');
    const closeModal = document.querySelector('.close-modal');
    const actionForm = document.getElementById('userActionForm');
    
    let currentUserId = null;
    let currentAction = null;
    
    // Message buttons
    document.querySelectorAll('.message-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            currentUserId = this.getAttribute('data-userid');
            currentAction = 'message';
            modalTitle.textContent = 'Send Message to User';
            actionForm.reset();
            modal.style.display = 'block';
        });
    });
    
    // Ban buttons
    document.querySelectorAll('.ban-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            currentUserId = this.getAttribute('data-userid');
            currentAction = 'ban';
            modalTitle.textContent = 'Ban User';
            document.getElementById('actionMessage').placeholder = 'Enter reason for banning this user...';
            modal.style.display = 'block';
        });
    });
    
    // Close modal
    closeModal.addEventListener('click', function() {
        modal.style.display = 'none';
    });
    
    // Close when clicking outside modal
    window.addEventListener('click', function(event) {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
    
    // Form submission
    actionForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const message = document.getElementById('actionMessage').value;
        
        // Here you would typically make an AJAX call to your server
        console.log(`Performing ${currentAction} on user ${currentUserId} with message: ${message}`);
        
        // Show success message
        alert(`Action "${currentAction}" submitted for user ${currentUserId}`);
        
        // Close modal
        modal.style.display = 'none';
    });
}
