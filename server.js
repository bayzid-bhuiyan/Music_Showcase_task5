const express = require('express');
const path = require('path');
const apiRoutes = require('./src/routes/apiRoutes');

const app = express();

// Use the PORT environment variable if cPanel provides one, otherwise 3000
const PORT = process.env.PORT || 3000;

// 1. Serve Static Files (The Frontend)
// This makes sure styles.css, app.js, and index.html are accessible
app.use(express.static(path.join(__dirname, 'public')));

// 2. Mount API Routes (The Backend)
// Any URL starting with /api goes to your router
app.use('/api', apiRoutes);

// 3. Start the Server
app.listen(PORT, () => {
    console.log(`Music Showcase Server running on port ${PORT}`);
});