// ============================================================================
// DYNAMIC QUOTE GENERATOR - Complete Implementation
// Tasks 1-4: DOM Manipulation, Web Storage, Filtering, and Server Sync
// ============================================================================

// Initial quotes array with sample data
let quotes = [
  { text: "The only way to do great work is to love what you do.", category: "Inspiration" },
  { text: "Innovation distinguishes between a leader and a follower.", category: "Leadership" },
  { text: "Life is what happens when you're busy making other plans.", category: "Life" },
  { text: "The future belongs to those who believe in the beauty of their dreams.", category: "Dreams" },
  { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", category: "Motivation" },
  { text: "Believe you can and you're halfway there.", category: "Inspiration" },
  { text: "The best time to plant a tree was 20 years ago. The second best time is now.", category: "Wisdom" },
  { text: "Your time is limited, don't waste it living someone else's life.", category: "Life" }
];

// Configuration for server sync
const SERVER_CONFIG = {
  API_URL: 'https://jsonplaceholder.typicode.com/posts',
  SYNC_INTERVAL: 60000, // Sync every 60 seconds
  LAST_SYNC_KEY: 'lastSyncTime'
};

let syncInterval;

// ============================================================================
// TASK 1: Basic DOM Manipulation and Quote Display
// ============================================================================

/**
 * Display a random quote from the current filtered set
 */
function showRandomQuote() {
  const quoteDisplay = document.getElementById('quoteDisplay');
  const categoryFilter = document.getElementById('categoryFilter').value;
  
  // Filter quotes based on selected category
  let filteredQuotes = quotes;
  if (categoryFilter !== 'all') {
    filteredQuotes = quotes.filter(quote => quote.category === categoryFilter);
  }
  
  if (filteredQuotes.length === 0) {
    quoteDisplay.innerHTML = '<p class="quote-text">No quotes available in this category.</p>';
    return;
  }
  
  // Select random quote
  const randomIndex = Math.floor(Math.random() * filteredQuotes.length);
  const randomQuote = filteredQuotes[randomIndex];
  
  // Update DOM with quote
  quoteDisplay.innerHTML = `
    <p class="quote-text">"${randomQuote.text}"</p>
    <p class="quote-category">— ${randomQuote.category}</p>
  `;
  
  // Save last viewed quote to session storage
  sessionStorage.setItem('lastViewedQuote', JSON.stringify(randomQuote));
}

/**
 * Create the add quote form dynamically (TASK 1 requirement)
 */
function createAddQuoteForm() {
  const formContainer = document.createElement('div');
  formContainer.className = 'add-quote-form';
  formContainer.innerHTML = `
    <h2 style="margin-bottom: 15px; color: #667eea;">Add New Quote</h2>
    <div class="form-group">
      <label for="newQuoteText">Quote Text:</label>
      <input id="newQuoteText" type="text" placeholder="Enter a new quote" />
    </div>
    <div class="form-group">
      <label for="newQuoteCategory">Category:</label>
      <input id="newQuoteCategory" type="text" placeholder="Enter quote category" />
    </div>
    <button onclick="addQuote()">Add Quote</button>
  `;
  
  return formContainer;
}

/**
 * Add a new quote to the collection
 */
function addQuote() {
  const newQuoteText = document.getElementById('newQuoteText').value.trim();
  const newQuoteCategory = document.getElementById('newQuoteCategory').value.trim();
  
  // Validation
  if (!newQuoteText || !newQuoteCategory) {
    showNotification('Please fill in both quote text and category!', 'error');
    return;
  }
  
  // Create new quote object
  const newQuote = {
    text: newQuoteText,
    category: newQuoteCategory
  };
  
  // Add to quotes array
  quotes.push(newQuote);
  
  // Save to local storage
  saveQuotes();
  
  // Update categories dropdown
  populateCategories();
  
  // Clear input fields
  document.getElementById('newQuoteText').value = '';
  document.getElementById('newQuoteCategory').value = '';
  
  // Show notification
  showNotification('Quote added successfully!', 'success');
  
  // Display the new quote
  const quoteDisplay = document.getElementById('quoteDisplay');
  quoteDisplay.innerHTML = `
    <p class="quote-text">"${newQuote.text}"</p>
    <p class="quote-category">— ${newQuote.category}</p>
  `;
  
  // Post the new quote to server (simulated)
  postQuoteToServer(newQuote);
}

// ============================================================================
// TASK 2: Web Storage Integration and JSON Import/Export
// ============================================================================

/**
 * Save quotes to local storage
 */
function saveQuotes() {
  localStorage.setItem('quotes', JSON.stringify(quotes));
}

/**
 * Load quotes from local storage
 */
function loadQuotes() {
  const storedQuotes = localStorage.getItem('quotes');
  if (storedQuotes) {
    quotes = JSON.parse(storedQuotes);
  }
}

/**
 * Export quotes to JSON file
 */
function exportToJsonFile() {
  const dataStr = JSON.stringify(quotes, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `quotes_${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  showNotification('Quotes exported successfully!', 'success');
}

/**
 * Import quotes from JSON file
 */
function importFromJsonFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  
  const fileReader = new FileReader();
  fileReader.onload = function(e) {
    try {
      const importedQuotes = JSON.parse(e.target.result);
      
      // Validate imported data
      if (!Array.isArray(importedQuotes)) {
        throw new Error('Invalid format: Expected an array of quotes');
      }
      
      // Validate each quote has required properties
      for (const quote of importedQuotes) {
        if (!quote.text || !quote.category) {
          throw new Error('Invalid quote format: Each quote must have text and category');
        }
      }
      
      // Add imported quotes to existing quotes
      quotes.push(...importedQuotes);
      saveQuotes();
      populateCategories();
      
      showNotification(`Successfully imported ${importedQuotes.length} quotes!`, 'success');
      
      // Reset file input
      event.target.value = '';
    } catch (error) {
      showNotification(`Import failed: ${error.message}`, 'error');
    }
  };
  fileReader.readAsText(file);
}

// ============================================================================
// TASK 3: Category Filtering System
// ============================================================================

/**
 * Populate categories dropdown with unique categories from quotes
 */
function populateCategories() {
  const categoryFilter = document.getElementById('categoryFilter');
  const currentSelection = categoryFilter.value;
  
  // Extract unique categories
  const categories = [...new Set(quotes.map(quote => quote.category))];
  categories.sort();
  
  // Clear existing options except "All Categories"
  categoryFilter.innerHTML = '<option value="all">All Categories</option>';
  
  // Add category options
  categories.forEach(category => {
    const option = document.createElement('option');
    option.value = category;
    option.textContent = category;
    categoryFilter.appendChild(option);
  });
  
  // Restore previous selection if it still exists
  if (categories.includes(currentSelection)) {
    categoryFilter.value = currentSelection;
  } else if (currentSelection !== 'all') {
    categoryFilter.value = 'all';
  }
  
  // Save current filter to local storage
  localStorage.setItem('selectedCategory', categoryFilter.value);
}

/**
 * Filter quotes based on selected category
 */
function filterQuotes() {
  const categoryFilter = document.getElementById('categoryFilter');
  localStorage.setItem('selectedCategory', categoryFilter.value);
  showRandomQuote();
}

/**
 * Restore last selected category filter
 */
function restoreLastFilter() {
  const lastCategory = localStorage.getItem('selectedCategory');
  if (lastCategory) {
    const categoryFilter = document.getElementById('categoryFilter');
    categoryFilter.value = lastCategory;
  }
}

// ============================================================================
// TASK 4: Server Sync and Conflict Resolution
// ============================================================================

/**
 * Post a new quote to the server (simulated)
 */
async function postQuoteToServer(quote) {
  try {
    const response = await fetch(SERVER_CONFIG.API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: quote.text,
        body: quote.category,
        userId: 1
      })
    });
    
    if (!response.ok) {
      throw new Error('Failed to post quote to server');
    }
    
    const data = await response.json();
    console.log('Quote posted to server:', data);
    
  } catch (error) {
    console.error('Error posting quote to server:', error);
  }
}

/**
 * Fetch quotes from server (simulated)
 */
async function fetchQuotesFromServer() {
  try {
    updateSyncStatus('Syncing with server...', 'syncing');
    
    const response = await fetch(SERVER_CONFIG.API_URL, {
      method: "GET",
      headers: {
        "Content-Type": "application/json"
      }
    });
    
    if (!response.ok) {
      throw new Error('Server request failed');
    }
    
    const serverData = await response.json();
    
    // Simulate converting server data to quote format
    // In a real app, the server would return actual quotes
    const serverQuotes = serverData.slice(0, 3).map(item => ({
      text: item.title,
      category: 'Server',
      serverId: item.id,
      serverTimestamp: Date.now()
    }));
    
    // Conflict resolution: merge server quotes with local quotes
    syncQuotesWithServer(serverQuotes);
    
    // Update last sync time
    localStorage.setItem(SERVER_CONFIG.LAST_SYNC_KEY, Date.now().toString());
    
    updateSyncStatus(`Last synced: ${new Date().toLocaleTimeString()}`, 'synced');
    
  } catch (error) {
    console.error('Sync error:', error);
    updateSyncStatus('Sync failed. Using local data.', 'error');
  }
}

/**
 * Sync and merge server quotes with local quotes
 * Conflict resolution: Server data takes precedence for items with same serverId
 */
function syncQuotesWithServer(serverQuotes) {
  let conflictsResolved = 0;
  let newQuotesAdded = 0;
  
  serverQuotes.forEach(serverQuote => {
    // Check if quote already exists (by serverId)
    const existingIndex = quotes.findIndex(q => q.serverId === serverQuote.serverId);
    
    if (existingIndex !== -1) {
      // Conflict: Update existing quote with server data
      quotes[existingIndex] = serverQuote;
      conflictsResolved++;
    } else {
      // New quote from server
      quotes.push(serverQuote);
      newQuotesAdded++;
    }
  });
  
  // Save updated quotes
  saveQuotes();
  populateCategories();
  
  // Notify user if there were changes
  if (conflictsResolved > 0 || newQuotesAdded > 0) {
    const message = `Sync complete: ${newQuotesAdded} new quotes, ${conflictsResolved} conflicts resolved`;
    showNotification(message, 'success');
    alert('Quotes synced with server!');
  }
}

/**
 * Update sync status display
 */
function updateSyncStatus(message, status) {
  const syncStatus = document.getElementById('syncStatus');
  syncStatus.textContent = message;
  syncStatus.className = `sync-status ${status}`;
}

/**
 * Start automatic syncing
 */
function startAutoSync() {
  // Initial sync
  fetchQuotesFromServer();
  
  // Set up periodic sync
  syncInterval = setInterval(() => {
    fetchQuotesFromServer();
  }, SERVER_CONFIG.SYNC_INTERVAL);
}

/**
 * Stop automatic syncing
 */
function stopAutoSync() {
  if (syncInterval) {
    clearInterval(syncInterval);
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Show notification to user
 */
function showNotification(message, type) {
  // Remove existing notifications
  const existingNotifications = document.querySelectorAll('.notification');
  existingNotifications.forEach(n => n.remove());
  
  // Create new notification
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.textContent = message;
  document.body.appendChild(notification);
  
  // Auto-remove after 3 seconds
  setTimeout(() => {
    notification.remove();
  }, 3000);
}

/**
 * Display last viewed quote from session storage
 */
function displayLastViewedQuote() {
  const lastQuote = sessionStorage.getItem('lastViewedQuote');
  if (lastQuote) {
    const quote = JSON.parse(lastQuote);
    const quoteDisplay = document.getElementById('quoteDisplay');
    quoteDisplay.innerHTML = `
      <p class="quote-text">"${quote.text}"</p>
      <p class="quote-category">— ${quote.category}</p>
      <p style="font-size: 0.8em; color: #999; margin-top: 10px;">(Last viewed quote)</p>
    `;
  }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

/**
 * Initialize the application
 */
function initializeApp() {
  // Load quotes from local storage
  loadQuotes();
  
  // Populate categories dropdown
  populateCategories();
  
  // Restore last selected filter
  restoreLastFilter();
  
  // Display last viewed quote if available
  displayLastViewedQuote();
  
  // Start automatic server sync
  startAutoSync();
  
  // Set up event listeners
  document.getElementById('newQuote').addEventListener('click', showRandomQuote);
  document.getElementById('categoryFilter').addEventListener('change', filterQuotes);
  document.getElementById('exportQuotes').addEventListener('click', exportToJsonFile);
  document.getElementById('importFile').addEventListener('change', importFromJsonFile);
  document.getElementById('syncNow').addEventListener('click', fetchQuotesFromServer);
  
  // Display initial quote
  showRandomQuote();
  
  console.log('Dynamic Quote Generator initialized successfully!');
  console.log(`Loaded ${quotes.length} quotes`);
}

// Start the app when DOM is fully loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}