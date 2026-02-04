// FIX: Use .WaveFile property for safer importing
const WaveFile = require('wavefile').WaveFile; 
const RNG = require('../utils/rng');

exports.generateWav = (seed, id) => {
    const rng = new RNG(seed + id);
    const wav = new WaveFile();

    const sampleRate = 44100;
    const durationSeconds = 5; 
    const totalSamples = sampleRate * durationSeconds;
    
    // FIX: Use Float32Array for '32f' WAV format
    const samples = new Float32Array(totalSamples);

    const scales = {
        'major': [261.63, 293.66, 329.63, 392.00, 440.00],
        'minor': [261.63, 293.66, 311.13, 349.23, 392.00],
        'blues': [261.63, 311.13, 349.23, 369.99, 392.00]
    };
    
    const selectedScale = scales[rng.pick(Object.keys(scales))];
    const noteDuration = rng.pick([0.125, 0.25, 0.5]); 
    const samplesPerNote = Math.floor(sampleRate * noteDuration);
    const instrument = rng.pick(['sine', 'square', 'triangle', 'sawtooth']);

    let currentFreq = rng.pick(selectedScale);

    for (let i = 0; i < totalSamples; i++) {
        if (i % samplesPerNote === 0) {
            currentFreq = rng.pick(selectedScale);
            if (rng.next() > 0.9) currentFreq = 0;
        }

        const time = i / sampleRate;
        const positionInNote = (i % samplesPerNote) / samplesPerNote;
        const volume = 0.5 * (1 - positionInNote); 

        let val = 0;

        if (currentFreq > 0) {
            if (instrument === 'sine') {
                val = Math.sin(2 * Math.PI * currentFreq * time);
            } else if (instrument === 'square') {
                val = Math.sin(2 * Math.PI * currentFreq * time) > 0 ? 0.5 : -0.5;
            } else if (instrument === 'triangle') {
                val = Math.asin(Math.sin(2 * Math.PI * currentFreq * time)) * (2 / Math.PI);
            } else if (instrument === 'sawtooth') {
                val = -1 + (2 * ((currentFreq * time) % 1));
            }
            val += 0.2 * Math.sin(2 * Math.PI * (currentFreq / 2) * time);
            samples[i] = val * volume;
        } else {
            samples[i] = 0;
        }
    }

    // Generate 32-bit float WAV
    wav.fromScratch(1, sampleRate, '32f', samples);
    
    return Buffer.from(wav.toBuffer());
};