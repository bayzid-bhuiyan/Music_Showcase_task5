// src/services/coverGenerator.js
const RNG = require('../utils/rng');

exports.generateImage = async ({ title, artist, seed }) => {
    const rng = new RNG(seed);

    // 1. COLORS
    const colors = ['#FF5733', '#FFC300', '#DAF7A6', '#33FFBD', '#3380FF', '#FF33F6', '#E91E63', '#9C27B0'];
    const bgColor = rng.pick(colors);
    let accentColor = rng.pick(colors);
    while (accentColor === bgColor) accentColor = rng.pick(colors);
    
    // Text Sanitization (XML escape)
    const safeTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').toUpperCase().substring(0, 15);
    const safeArtist = artist.replace(/&/g, '&amp;').replace(/</g, '&lt;').substring(0, 20);

    // 2. CHOOSE A DESIGN STYLE
    const style = rng.pick(['starburst', 'retro', 'geometric', 'stripes']);
    
    let svgContent = '';

    // --- DESIGN 1: STARBURST (Pop Art) ---
    if (style === 'starburst') {
        const spikes = rng.nextRange(12, 20);
        let burstPath = "";
        const cx = 150, cy = 150, outerR = 140, innerR = 90;
        let rot = Math.PI / 2 * 3;
        const step = Math.PI / spikes;

        burstPath += `M ${cx} ${cy - outerR} `;
        for (let i = 0; i < spikes; i++) {
            let x = cx + Math.cos(rot) * outerR;
            let y = cy + Math.sin(rot) * outerR;
            burstPath += `L ${x} ${y} `;
            rot += step;
            x = cx + Math.cos(rot) * innerR;
            y = cy + Math.sin(rot) * innerR;
            burstPath += `L ${x} ${y} `;
            rot += step;
        }
        burstPath += "Z";
        
        svgContent = `
            <rect width="300" height="300" fill="${bgColor}" />
            <path d="${burstPath}" fill="${accentColor}" stroke="black" stroke-width="3" />
            <circle cx="150" cy="150" r="50" fill="#333" />
        `;
    } 
    
    // --- DESIGN 2: RETRO SUN (Synthwave Vibe) ---
    else if (style === 'retro') {
        let lines = '';
        for(let i=150; i<300; i+=20) {
            lines += `<rect x="0" y="${i}" width="300" height="10" fill="${accentColor}" />`;
        }
        svgContent = `
            <rect width="300" height="300" fill="#222" />
            <circle cx="150" cy="150" r="100" fill="${bgColor}" />
            ${lines}
        `;
    }

    // --- DESIGN 3: GEOMETRIC CIRCLES (Modern) ---
    else if (style === 'geometric') {
        let shapes = '';
        for(let i=0; i<5; i++) {
            const r = rng.nextRange(20, 80);
            const cx = rng.nextRange(0, 300);
            const cy = rng.nextRange(0, 300);
            const opacity = 0.3 + (rng.next() * 0.5);
            shapes += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${accentColor}" opacity="${opacity}" />`;
        }
        svgContent = `
            <rect width="300" height="300" fill="${bgColor}" />
            ${shapes}
            <rect x="50" y="50" width="200" height="200" fill="none" stroke="white" stroke-width="5" />
        `;
    }

    // --- DESIGN 4: DIAGONAL STRIPES (Industrial) ---
    else { 
        let stripes = '';
        for(let i=-150; i<450; i+=40) {
            stripes += `<line x1="${i}" y1="0" x2="${i+300}" y2="300" stroke="${accentColor}" stroke-width="20" />`;
        }
        svgContent = `
            <rect width="300" height="300" fill="${bgColor}" />
            ${stripes}
            <rect x="20" y="20" width="260" height="260" stroke="black" stroke-width="8" fill="none" />
        `;
    }

    // 3. COMBINE WITH TEXT
    // We add a semi-transparent text box so text is readable on ANY background
    const finalSvg = `
    <svg width="300" height="300" xmlns="http://www.w3.org/2000/svg">
        ${svgContent}
        
        <rect x="0" y="30" width="300" height="60" fill="rgba(255,255,255,0.9)" />
        <text x="150" y="70" font-family="Arial, sans-serif" font-weight="bold" font-size="28" text-anchor="middle" fill="black">${safeTitle}</text>
        
        <rect x="0" y="230" width="300" height="40" fill="rgba(0,0,0,0.8)" />
        <text x="150" y="258" font-family="Arial, sans-serif" font-size="20" text-anchor="middle" fill="white">${safeArtist}</text>
    </svg>
    `;

    return Buffer.from(finalSvg);
};