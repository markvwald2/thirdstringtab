// Global state
let isScrolling = false;
let isPaused = false;
let startDelay = true;
let currentActiveSong = null;
let allSongs = []; // Will store all songs
let displayedSongs = []; // Will store currently displayed/filtered songs

function songPath(id) {
    return `/songs/${id}/`;
}

document.addEventListener("DOMContentLoaded", function () {
    const sidebar = document.getElementById('sidebar');
    const toggleSidebarButton = document.getElementById('toggleSidebar');
    const content = document.getElementById('content');
    
    toggleSidebarButton.addEventListener('click', function() {
        sidebar.classList.toggle('hidden');
        content.classList.toggle('expanded');
        
        if (sidebar.classList.contains('hidden')) {
            toggleSidebarButton.style.right = '-40px';
        } else {
            toggleSidebarButton.style.right = '0';
        }
    });

    const searchBar = document.getElementById("searchBar");
    const bandListDiv = document.getElementById("bandList");
    const tabDisplay = document.getElementById("tabDisplay");

    const heading = document.querySelector("h2");
    const copyLink = document.getElementById("copyLink");
    const homeTitle = "Zero Bureau Guitar Tablature";
    let selectedSongId;
    let tabRequest;

    // Function to initialize all songs
    function initializeAllSongs() {
        allSongs = [];
        data.forEach(band => {
            band.items.forEach(song => {
                allSongs.push({
                    id: song.id,
                    bandName: band.text,
                    songName: song.text,
                    url: song.url
                });
            });
        });
    }

    function updateScrollIcon() {
        if (!selectedSongId) return;
        
        const scrollStatus = document.getElementById('headerScrollStatus');
        if (!scrollStatus) return;
        
        if (!isScrolling) {
            scrollStatus.style.visibility = 'hidden';
            return;
        }
        
        scrollStatus.style.visibility = 'visible';
        
        if (!isPaused) {
            scrollStatus.innerHTML = '⏵︎';
            scrollStatus.title = 'Auto-scrolling (Press Space to Pause)';
        } else {
            scrollStatus.innerHTML = '⏸︎';
            scrollStatus.title = 'Paused (Press Space to Resume)';
        }
    }

    function selectSong(id) {
        if (location.pathname !== songPath(id)) {
            history.pushState(null, "", songPath(id));
        }
        showCurrentPage();
    }

    function showCurrentPage() {
        const id = location.pathname.match(/^\/songs\/([a-z0-9_-]+)\/?$/)?.[1];
        const song = allSongs.find(song => song.id === id);
        selectedSongId = song?.id;

        currentActiveSong?.classList.remove("active");
        currentActiveSong?.removeAttribute("aria-current");
        currentActiveSong = displayedSongs.find(link => link.dataset.songId === selectedSongId) ?? null;
        currentActiveSong?.classList.add("active");
        currentActiveSong?.setAttribute("aria-current", "page");

        tabRequest?.abort();
        clearTimeout(startDelay);
        clearInterval(window.scrollInterval);
        isScrolling = false;
        isPaused = false;
        document.getElementById("headerScrollStatus").style.visibility = "hidden";
        copyLink.hidden = !song;
        copyLink.textContent = "Copy link";

        if (!song) {
            heading.textContent = "Zero Bureau Tab";
            document.title = homeTitle;
            tabDisplay.textContent = "Select a song to view its tablature, dummy.";
            return;
        }

        heading.textContent = `${song.bandName} - ${song.songName}`;
        document.title = `${heading.textContent} | ${homeTitle}`;
        displayTab(song.url);
    }

    function createSongLink(song) {
        const link = document.createElement("a");
        link.className = "song";
        link.textContent = song.text;
        link.href = songPath(song.id);
        link.dataset.songId = song.id;
        if (song.id === selectedSongId) {
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
            currentActiveSong = link;
        }

        link.addEventListener("click", event => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            selectSong(song.id);
        });
        return link;
    }

    function searchData() {
        const query = searchBar.value.toLowerCase();
        bandListDiv.innerHTML = "";
        displayedSongs = [];
        currentActiveSong = null;

        data.forEach((band) => {
            const bandNameMatches = band.text.toLowerCase().includes(query);
            const matchingSongs = band.items.filter(song => song.text.toLowerCase().includes(query));

            if (bandNameMatches || matchingSongs.length > 0) {
                const bandDiv = document.createElement("div");
                bandDiv.classList.add("band");

                const arrow = document.createElement("span");
                arrow.classList.add("arrow");
                arrow.textContent = "▶";

                const bandText = document.createElement("span");
                bandText.textContent = band.text;

                bandDiv.appendChild(arrow);
                bandDiv.appendChild(bandText);

                const songListDiv = document.createElement("div");
                songListDiv.classList.add("songList");
                songListDiv.style.display = "none";

                if (bandNameMatches) {
                    band.items.forEach((song) => {
                        const songDiv = createSongLink(song);
                        songListDiv.appendChild(songDiv);
                        displayedSongs.push(songDiv);
                    });
                } else {
                    songListDiv.style.display = "block";
                    matchingSongs.forEach((song) => {
                        const songDiv = createSongLink(song);
                        songListDiv.appendChild(songDiv);
                        displayedSongs.push(songDiv);
                    });
                }

                bandDiv.onclick = function () {
                    if (bandNameMatches) {
                        const isExpanded = songListDiv.style.display === "block";
                        songListDiv.style.display = isExpanded ? "none" : "block";
                        arrow.textContent = isExpanded ? "▶" : "▼";
                    }
                };

                bandListDiv.appendChild(bandDiv);
                bandListDiv.appendChild(songListDiv);
            }
        });
    }

    async function displayTab(url) {
        const request = new AbortController();
        tabRequest = request;
        tabDisplay.textContent = "Loading tablature…";
        tabDisplay.scrollTop = 0;

        try {
            const response = await fetch(`/${url}`, { signal: request.signal });
            if (!response.ok) throw new Error("Failed to load tab file.");
            const text = await response.text();
            if (request.signal.aborted) return;
            tabDisplay.textContent = text;

            if (tabDisplay.scrollHeight > tabDisplay.clientHeight) {
                initAutoScroll();
            }
        } catch (error) {
            if (request.signal.aborted) return;
            tabDisplay.textContent = "Error loading tab file.";
            console.error("Error:", error);
        }
    }

    function clearSearch() {
        document.getElementById('searchBar').value = '';
        searchData();
    }

    function initAutoScroll(delay = 20000, scrollSpeed = 0.4) {
        if (window.scrollInterval) {
            clearInterval(window.scrollInterval);
        }
        if (startDelay) {
            clearTimeout(startDelay);
        }

        tabDisplay.scrollTop = 0;
        isScrolling = true;
        isPaused = false;
        updateScrollIcon();

        startDelay = setTimeout(() => {
            const contentHeight = tabDisplay.scrollHeight;
            const viewportHeight = tabDisplay.clientHeight;
            
            if (contentHeight > viewportHeight) {
                startScrolling(scrollSpeed);
            } else {
                isScrolling = false;
                updateScrollIcon();
            }
        }, delay);
    }

    function startScrolling(scrollSpeed) {
        const maxScroll = tabDisplay.scrollHeight - tabDisplay.clientHeight;
        let currentPosition = tabDisplay.scrollTop;

        window.scrollInterval = setInterval(() => {
            if (!isPaused) {
                if (currentPosition >= maxScroll) {
                    clearInterval(window.scrollInterval);
                    isScrolling = false;
                    updateScrollIcon();
                    return;
                }
                
                currentPosition += scrollSpeed;
                tabDisplay.scrollTop = currentPosition;
            }
        }, 50);
    }

    // Event listeners
    searchBar.addEventListener("input", searchData);
    document.getElementById('clearSearch').addEventListener("click", clearSearch);
    
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && isScrolling) {
            e.preventDefault();
            isPaused = !isPaused;
            updateScrollIcon();
        }
    });

    document.addEventListener('wheel', () => {
        if (window.scrollInterval) {
            clearInterval(window.scrollInterval);
            isScrolling = false;
            updateScrollIcon();
        }
    });

    document.addEventListener('touchstart', () => {
        if (window.scrollInterval) {
            clearInterval(window.scrollInterval);
            isScrolling = false;
            updateScrollIcon();
        }
    });

    // Random song handler
    document.getElementById("randomSong").addEventListener("click", function () {
        if (allSongs.length === 0) return;

        const randomSong = allSongs[Math.floor(Math.random() * allSongs.length)];
        selectSong(randomSong.id);
    });

    window.addEventListener("popstate", showCurrentPage);
    copyLink.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(location.href);
            copyLink.textContent = "Copied";
        } catch {
            copyLink.textContent = "Copy from address bar";
        }
    });

    // Initialize
    initializeAllSongs();
    searchData();
    showCurrentPage();
});