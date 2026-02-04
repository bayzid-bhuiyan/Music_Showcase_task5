const express = require('express');
const router = express.Router();
const dataController = require('../controllers/dataController');
const mediaController = require('../controllers/mediaController');

/**
 * DATA ROUTES
 */
// Route: Get a batch of 20 songs for Table or Gallery View
router.get('/songs', dataController.getSongs);

/**
 * MEDIA & EXPORT ROUTES
 */
// Route: Get the generated audio file for a specific song
router.get('/audio', mediaController.getAudio);

// Route: Get the dynamically generated album cover
router.get('/cover', mediaController.getCover);

// Route: Export a SINGLE specific song to a ZIP archive
router.get('/export-single', mediaController.exportSingle);

// NOTE: The global '/export' route is REMOVED because 
// we removed the button from the frontend.

module.exports = router;