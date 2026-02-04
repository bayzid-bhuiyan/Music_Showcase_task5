const { faker: fakerEN_US, fakerDE, fakerUK } = require('@faker-js/faker');
const RNG = require('../utils/rng');

// Map locale codes (from your JSON config) to the specific Faker instances
const fakerInstances = {
    'en_US': fakerEN_US,
    'de': fakerDE,
    'uk': fakerUK
};

/**
 * Helper: Calculate likes based on probability.
 * Consumes exactly 1 RNG call to ensure the sequence stays synced.
 */
const calculateLikes = (rng, average) => {
    const integerPart = Math.floor(average);
    const fractionalPart = average - integerPart;
    const randomValue = rng.next(); // Always consume one random number
    return integerPart + (randomValue < fractionalPart ? 1 : 0);
};

/**
 * GENERATE BATCH (For Table/Gallery Views)
 */
exports.generateBatch = ({ seed, page, regionConfig, likesAvg }) => {
    const BATCH_SIZE = 20;
    const batchData = [];
    const combinedSeed = `${seed}-${page}`;
    
    // 1. Initialize Custom RNG
    const rng = new RNG(combinedSeed);

    // 2. Select Faker Instance
    // FIX: Uses the "locale_code" from your JSON files (e.g., "de", "uk")
    let selectedFaker = fakerInstances[regionConfig.locale_code];
    
    if (!selectedFaker) {
        console.warn(`[FakerService] Warning: Locale '${regionConfig.locale_code}' not found. Falling back to English.`);
        selectedFaker = fakerInstances['en_US'];
    }

    // Convert seed string to number for Faker
    const baseSeedNum = rng._stringToNumber(combinedSeed);

    for (let i = 0; i < BATCH_SIZE; i++) {
        const sequenceIndex = (page - 1) * BATCH_SIZE + (i + 1);

        // 3. Re-seed Faker per song to ensure consistency
        selectedFaker.seed(baseSeedNum + i);

        // Generate Lyrics
        const line1 = selectedFaker.lorem.words(5);
        const line2 = selectedFaker.lorem.words(4);

        // Generate Song Data
        const song = {
            index: sequenceIndex,
            id: `s_${sequenceIndex}`,
            title: selectedFaker.music.songName(),
            artist: selectedFaker.person.fullName(),
            // RNG calls must be in specific order to match 'getSingleSongMeta'
            album: rng.pick(regionConfig.album_types),
            genre: rng.pick(regionConfig.genres),
            review: rng.pick(regionConfig.reviews || ["A great track!"]),
            likes: calculateLikes(rng, likesAvg),
            lyrics: [
                { time: 0.5, text: line1.charAt(0).toUpperCase() + line1.slice(1) },
                { time: 2.5, text: line2.charAt(0).toUpperCase() + line2.slice(1) }
            ]
        };

        batchData.push(song);
    }

    return batchData;
};

/**
 * GET SINGLE SONG METADATA (For Exports)
 * Reconstructs the state for a single song without generating the whole batch.
 */
exports.getSingleSongMeta = (seed, songIdStr, regionCode = 'en_US') => {
    const path = require('path');
    
    // Calculate position
    const index = parseInt(songIdStr.replace('s_', ''));
    const page = Math.ceil(index / 20);
    const positionInBatch = (index - 1) % 20;
    const combinedSeed = `${seed}-${page}`;

    // 1. Initialize RNG
    const rng = new RNG(combinedSeed);

    // 2. Load Region Config safely
    const safeRegion = ['en_US', 'de_DE', 'ua_UA'].includes(regionCode) ? regionCode : 'en_US';
    const configPath = path.join(__dirname, '../config/locales', `${safeRegion}.json`);
    const regionConfig = require(configPath);

    // 3. Fast-Forward RNG
    // We must skip the random calls made for previous songs in this batch.
    // Per song, we make exactly 4 calls to 'rng': album, genre, review, likes
    const rngCallsPerSong = 4;
    for (let i = 0; i < positionInBatch; i++) {
        for (let j = 0; j < rngCallsPerSong; j++) {
            rng.next(); // Skip
        }
    }

    // 4. Setup Faker
    let selectedFaker = fakerInstances[regionConfig.locale_code];
    if (!selectedFaker) selectedFaker = fakerInstances['en_US'];
    
    const baseSeedNum = rng._stringToNumber(combinedSeed);
    selectedFaker.seed(baseSeedNum + positionInBatch);

    // 5. Generate Data
    const line1 = selectedFaker.lorem.words(5);
    const line2 = selectedFaker.lorem.words(4);

    return {
        index: index,
        id: songIdStr,
        title: selectedFaker.music.songName(),
        artist: selectedFaker.person.fullName(),
        album: rng.pick(regionConfig.album_types),
        genre: rng.pick(regionConfig.genres),
        review: rng.pick(regionConfig.reviews || ["A great track!"]),
        likes: calculateLikes(rng, 0),
        lyrics: [
            { time: 0.5, text: line1.charAt(0).toUpperCase() + line1.slice(1) },
            { time: 2.5, text: line2.charAt(0).toUpperCase() + line2.slice(1) }
        ]
    };
};