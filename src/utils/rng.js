/**
 * Custom Seeded Random Number Generator
 * Ensures identical output for the same seed across all platforms.
 */
class RNG {
    constructor(seed) {
        // Convert string seed to a number hash
        this.state = this._stringToNumber(seed);
    }

    // Simple hash function to turn a string (e.g., "abc") into a number
    _stringToNumber(str) {
        let hash = 0;
        if (typeof str === 'number') return str;
        str = str.toString();
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit integer
        }
        return Math.abs(hash);
    }

    // Returns a pseudo-random number between 0 and 1
    next() {
        this.state = (this.state * 9301 + 49297) % 233280;
        return this.state / 233280;
    }

    // Helper: Get random integer between min and max
    nextRange(min, max) {
        return Math.floor(this.next() * (max - min + 1)) + min;
    }
    
    // Helper: Pick random item from array
    pick(array) {
        return array[this.nextRange(0, array.length - 1)];
    }
}

module.exports = RNG;