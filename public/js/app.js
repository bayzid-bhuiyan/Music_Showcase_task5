/**
 * Frontend Logic for Music Store Showcase
 * Handles state, events, data fetching, and rendering.
 */

// STATE MANAGEMENT
let state = {
    seed: '12345',
    region: 'en_US',
    likes: 0,
    page: 1,        // Current page for Table View
    galleryPage: 1, // Current page for Gallery View
    mode: 'table',  // 'table' or 'gallery'
    isLoading: false
};

// DOM ELEMENTS
const elements = {
    tbody: document.getElementById('table-body'),
    galleryGrid: document.getElementById('gallery-grid'),
    seedInput: document.getElementById('seed-input'),
    regionSelect: document.getElementById('region-select'),
    likesRange: document.getElementById('likes-range'),
    likesDisplay: document.getElementById('likes-display'),
    randomBtn: document.getElementById('random-seed-btn'),
    viewTableBtn: document.getElementById('view-table'),
    viewGalleryBtn: document.getElementById('view-gallery'),
    nextBtn: document.getElementById('next-page'),
    prevBtn: document.getElementById('prev-page'),
    pageIndicator: document.getElementById('page-indicator'),
    tableView: document.getElementById('table-view'),
    galleryView: document.getElementById('gallery-view'),
    paginationBar: document.querySelector('.pagination')
};

// INITIALIZATION
document.addEventListener('DOMContentLoaded', () => {
    fetchData(); // Load the first batch of data immediately
    setupEventListeners();
});

// EVENT LISTENERS
function setupEventListeners() {
    // 1. Region Change (Resets everything)
    elements.regionSelect.addEventListener('change', (e) => {
        state.region = e.target.value;
        resetAndFetch();
    });

    // 2. Likes Slider (Updates dynamically without reset)
    elements.likesRange.addEventListener('input', (e) => {
        state.likes = parseFloat(e.target.value);
        elements.likesDisplay.innerText = state.likes;
        fetchData(false);
    });

    // 3. Seed Input (With 0.5s delay to stop spamming)
    let seedTimeout;
    elements.seedInput.addEventListener('input', (e) => {
        clearTimeout(seedTimeout);
        seedTimeout = setTimeout(() => {
            state.seed = e.target.value || 'random';
            resetAndFetch();
        }, 500);
    });

    // 4. Random Seed Button
    elements.randomBtn.addEventListener('click', () => {
        const newSeed = Math.floor(Math.random() * 999999).toString();
        state.seed = newSeed;
        elements.seedInput.value = newSeed;
        resetAndFetch();
    });

    // 5. View Switching (Table vs Gallery)
    elements.viewTableBtn.addEventListener('click', () => switchView('table'));
    elements.viewGalleryBtn.addEventListener('click', () => switchView('gallery'));

    // 6. Pagination (Table View)
    elements.nextBtn.addEventListener('click', () => {
        state.page++;
        fetchData();
    });

    elements.prevBtn.addEventListener('click', () => {
        if (state.page > 1) {
            state.page--;
            fetchData();
        }
    });

    // 7. Infinite Scroll (Gallery View)
    window.addEventListener('scroll', () => {
        if (state.mode === 'gallery' && !state.isLoading) {
            // Check if user has scrolled near the bottom
            if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 100) {
                state.galleryPage++;
                fetchData(false, true);
            }
        }
    });
}

// LOGIC FUNCTIONS
function switchView(mode) {
    // 1. Update State
    state.mode = mode;

    // 2. Update UI Classes
    elements.tableView.classList.toggle('active-mode', mode === 'table');
    elements.galleryView.classList.toggle('active-mode', mode === 'gallery');
    elements.viewTableBtn.classList.toggle('active', mode === 'table');
    elements.viewGalleryBtn.classList.toggle('active', mode === 'gallery');
    
    // 3. Handle Pagination Bar Visibility
    if (mode === 'gallery') {
        elements.paginationBar.style.display = 'none';
    } else {
        elements.paginationBar.style.display = 'flex';
    }

    // 4. CRITICAL FIX: Fetch data for the new view!
    // Without this, switching views leaves the screen empty.
    if (mode === 'gallery' && elements.galleryGrid.children.length === 0) {
        fetchData();
    } else if (mode === 'table' && elements.tbody.children.length === 0) {
        fetchData();
    }
}

function resetAndFetch() {
    state.page = 1;
    state.galleryPage = 1;
    fetchData();
}

async function fetchData(reset = true, append = false) {
    if (state.isLoading) return;
    state.isLoading = true;

    // Determine which page number to ask for based on the current mode
    const currentPage = state.mode === 'table' ? state.page : state.galleryPage;
    elements.pageIndicator.innerText = `Page ${state.page}`;

    const url = `/api/songs?seed=${state.seed}&page=${currentPage}&region=${state.region}&likes=${state.likes}`;

    try {
        const response = await fetch(url);
        const json = await response.json();

        // Render to the correct container based on current mode
        if (state.mode === 'table') {
            renderTable(json.data);
        } else {
            renderGallery(json.data, append);
        }
    } catch (error) {
        console.error("Failed to fetch songs:", error);
    } finally {
        state.isLoading = false;
    }
}

// RENDER FUNCTIONS
function renderTable(songs) {
    elements.tbody.innerHTML = '';
    songs.forEach(song => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${song.index}</td>
            <td>${song.title}</td>
            <td>${song.artist}</td>
            <td>${song.album}</td>
            <td>${song.genre}</td>
            <td><i class="fas fa-heart" style="color: #3498db;"></i> ${song.likes}</td>
            <td>
                <div style="display: flex; gap: 12px; align-items: center;">
                    <button class="row-download-btn" title="Download Song ZIP">
                        <i class="fas fa-download"></i>
                    </button>
                    <i class="fas fa-chevron-down" style="color: var(--text-muted);"></i>
                </div>
            </td>
        `;

        const detailsTr = document.createElement('tr');
        detailsTr.className = 'details-row';
        detailsTr.style.display = 'none';
        detailsTr.innerHTML = `
            <td colspan="7">
                <div class="details-content">
                        <div class="loading-msg">Loading Media...</div>
                </div>
            </td>
        `;

        // Handle per-song download click
        const dlBtn = tr.querySelector('.row-download-btn');
        dlBtn.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevents row expansion
            window.location.href = `/api/export-single?seed=${state.seed}&id=${song.id}&region=${state.region}`;
        });

        tr.addEventListener('click', () => toggleDetails(song, detailsTr));

        elements.tbody.appendChild(tr);
        elements.tbody.appendChild(detailsTr);
    });
}

function renderGallery(songs, append) {
    if (!append) elements.galleryGrid.innerHTML = '';
    
    songs.forEach(song => {
        const card = document.createElement('div');
        card.className = 'gallery-card';
        const coverUrl = `/api/cover?seed=${state.seed}&id=${song.id}&region=${state.region}`;
        
        card.innerHTML = `
            <div style="position: relative; overflow: hidden;">
                <img src="${coverUrl}" alt="Cover" loading="lazy" style="display:block;">
                <button class="card-download-btn" title="Download ZIP">
                    <i class="fas fa-download"></i>
                </button>
            </div>
            <h3>${song.title}</h3>
            <p>${song.artist}</p>
            <small>${song.genre}</small>
        `;

        // Handle card download click
        const dlBtn = card.querySelector('.card-download-btn');
        dlBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            window.location.href = `/api/export-single?seed=${state.seed}&id=${song.id}&region=${state.region}`;
        });

        elements.galleryGrid.appendChild(card);
    });
}

// --- DETAILS EXPANSION WITH LYRICS ---
function toggleDetails(song, rowElement) {
    // 1. Toggle Row Display
    const isVisible = rowElement.style.display === 'table-row';
    document.querySelectorAll('.details-row').forEach(row => row.style.display = 'none');
    
    if (!isVisible) {
        rowElement.style.display = 'table-row';
        const contentDiv = rowElement.querySelector('.details-content');
        
        const coverUrl = `/api/cover?seed=${state.seed}&id=${song.id}&region=${state.region}`;
        const audioUrl = `/api/audio?seed=${state.seed}&id=${song.id}`;
        
        // Fallback if lyrics aren't generated yet
        const lyricsData = song.lyrics || [
            { time: 0.5, text: "Lyrics not available..." },
            { time: 2.5, text: "Please update backend." }
        ];

        // 2. Build HTML (Added Lyrics Section)
        contentDiv.innerHTML = `
            <div style="display:flex; gap: 20px; align-items:flex-start; width:100%;">
                <img src="${coverUrl}" class="cover-art" alt="Album Cover" style="width:150px; height:150px; border-radius:8px;">
                
                <div class="info-block" style="flex:1;">
                    <h3 style="margin-top:0;">${song.title}</h3>
                    <p><strong>Artist:</strong> ${song.artist}</p>
                    <p><strong>Album:</strong> ${song.album}</p>
                    
                    <audio id="audio-${song.id}" controls src="${audioUrl}" style="width:100%; margin-top:10px;"></audio>
                </div>

                <div class="lyrics-box" style="flex:1; background:#f3f4f6; padding:15px; border-radius:8px; height:150px; overflow-y:auto;">
                    <h4 style="margin:0 0 10px 0; color:#666; font-size: 0.9rem; text-transform: uppercase;">Lyrics</h4>
                    <div id="lyrics-content-${song.id}">
                        ${lyricsData.map((line, i) => 
                            `<p id="line-${song.id}-${i}" data-time="${line.time}" style="transition: all 0.2s; margin: 5px 0; color: #aaa; font-weight: 500;">
                                ♫ ${line.text}
                            </p>`
                        ).join('')}
                    </div>
                </div>
            </div>
        `;

        // 3. Add Synchronization Logic
        const audio = document.getElementById(`audio-${song.id}`);
        const lyricLines = lyricsData.map((_, i) => document.getElementById(`line-${song.id}-${i}`));

        audio.addEventListener('timeupdate', () => {
            const currentTime = audio.currentTime;

            lyricLines.forEach((p, index) => {
                const lineTime = parseFloat(p.getAttribute('data-time'));
                const nextTime = lyricLines[index + 1] ? parseFloat(lyricLines[index + 1].getAttribute('data-time')) : 999;

                if (currentTime >= lineTime && currentTime < nextTime) {
                    p.style.color = 'var(--primary)'; // Active Color (Green)
                    p.style.fontWeight = 'bold';
                    p.style.transform = 'scale(1.02) translateX(5px)';
                } else {
                    p.style.color = '#aaa'; // Inactive Color (Gray)
                    p.style.fontWeight = 'normal';
                    p.style.transform = 'scale(1)';
                }
            });
        });
    }
}