const path = require('path');
const fs = require('fs');
const fakerService = require('../services/fakerService');

// Helper to load locale JSON files
const loadLocaleConfig = (regionCode) => {
    // Default to en_US if region is missing or invalid
    const safeRegion = ['en_US', 'de_DE', 'ua_UA'].includes(regionCode) ? regionCode : 'en_US';
    const filePath = path.join(__dirname, '../config/locales', `${safeRegion}.json`);
    const rawData = fs.readFileSync(filePath);
    return JSON.parse(rawData);
};

exports.getSongs = (req, res) => {
    try {
        // 1. Parse Query Parameters
        const seed = req.query.seed || 'random';
        const page = parseInt(req.query.page) || 1;
        const region = req.query.region || 'en_US';
        const likesAvg = parseFloat(req.query.likes) || 0;

        // 2. Load Region Configuration (external file lookup)
        const regionConfig = loadLocaleConfig(region);

        // 3. Generate Data
        // We pass the config and params to the service
        const songs = fakerService.generateBatch({
            seed,
            page,
            regionConfig,
            likesAvg
        });

        // 4. Return JSON
        res.json({
            meta: { page, seed, region },
            data: songs
        });

    } catch (error) {
        console.error("Data Error:", error);
        res.status(500).json({ error: "Failed to generate songs" });
    }
};