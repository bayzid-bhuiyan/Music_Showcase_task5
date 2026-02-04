// src/controllers/mediaController.js
const musicGenerator = require('../services/musicGenerator');
const coverGenerator = require('../services/coverGenerator');
const fakerService = require('../services/fakerService');
const archiver = require('archiver');

/**
 * MEDIA CONTROLLER
 * Handles generation and serving of dynamic media files.
 */

// 1. Generate and Serve Audio (WAV)
exports.getAudio = async (req, res) => {
    try {
        const { seed, id } = req.query;
        
        // Generate audio
        const rawAudio = musicGenerator.generateWav(seed, id);
        
        // Buffer safety check
        const audioBuffer = Buffer.isBuffer(rawAudio) ? rawAudio : Buffer.from(rawAudio);
        
        res.set('Content-Type', 'audio/wav');
        res.send(audioBuffer);
    } catch (error) {
        console.error(`[Audio Error] ID: ${req.query.id} | Error:`, error.message);
        res.status(500).send("Audio generation failed");
    }
};

// 2. Generate and Serve Album Cover (SVG)
exports.getCover = async (req, res) => {
    try {
        const { seed, id, region = 'en_US' } = req.query;
        
        // 1. Fetch song metadata (Title, Artist)
        const songMeta = fakerService.getSingleSongMeta(seed, id, region);
        
        // 2. Generate Image (Now returns an SVG Buffer)
        const imageBuffer = await coverGenerator.generateImage({
            title: songMeta.title,
            artist: songMeta.artist,
            seed: seed + id
        });

        // --- CRITICAL UPDATE: Set Type to SVG ---
        res.set('Content-Type', 'image/svg+xml');
        res.send(imageBuffer);

    } catch (error) {
        console.error(`[Cover Error] ID: ${req.query.id} | Error:`, error.message);
        res.status(500).send("Cover generation failed");
    }
};

// 3. Export SINGLE Song to ZIP
exports.exportSingle = async (req, res) => {
    try {
        const { seed, id, region = 'en_US' } = req.query;
        
        // --- STEP 1: GENERATE DATA ---
        const songMeta = fakerService.getSingleSongMeta(seed, id, region);
        
        // Audio
        const rawAudio = musicGenerator.generateWav(seed, id);
        const audioBuffer = Buffer.isBuffer(rawAudio) ? rawAudio : Buffer.from(rawAudio);

        // Lyrics Text
        let lyricsText = "";
        if (songMeta.lyrics) {
            lyricsText = "\n\nLYRICS:\n" + songMeta.lyrics.map(l => `[${l.time}s] ${l.text}`).join('\n');
        }
        
        const textContent = 
`Title: ${songMeta.title}
Artist: ${songMeta.artist}
Album: ${songMeta.album}
Genre: ${songMeta.genre}
Region: ${region}
Seed: ${seed}
${lyricsText}`;

        // --- STEP 2: PREPARE FILENAME ---
        const safeTitle = (songMeta.title || "Song").replace(/[^a-z0-9]/gi, '_');
        const safeArtist = (songMeta.artist || "Artist").replace(/[^a-z0-9]/gi, '_');
        const filename = `${safeArtist}_-_${safeTitle}.zip`;

        // --- STEP 3: STREAM DOWNLOAD ---
        res.attachment(filename);

        const archive = archiver('zip', { zlib: { level: 9 } });
        archive.on('error', (err) => { 
            console.error("Archiver Error:", err);
            throw err; 
        });

        archive.pipe(res);

        // Add Audio
        archive.append(audioBuffer, { name: `${safeTitle}.wav` });
        
        // Add Info Text
        archive.append(textContent, { name: 'track_info.txt' });

        await archive.finalize();

    } catch (error) {
        console.error("Single Export Error:", error);
        if (!res.headersSent) {
            res.status(500).send("Export generation failed.");
        }
    }
};