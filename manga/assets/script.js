const urlParams = new URLSearchParams(window.location.search);
const mangaId = urlParams.get('id');

let currentChapterIndex = 0;
let allChapters = []; // store all loaded chapters

async function loadManga() {
    try {
        // Get manga details
        const res = await fetch(`https://api.mangadex.org/manga/${mangaId}`);
        const data = await res.json();
        const manga = data.data;
        const title = manga.attributes.title.en || "No English title";
        document.getElementById("title").textContent = title;
        
        // Update browser tab title
        document.title = title;

        // Cover
        const coverRel = manga.relationships.find(rel => rel.type === "cover_art");
        let coverUrl = "";
        if (coverRel) {
            const coverRes = await fetch(`https://api.mangadex.org/cover/${coverRel.id}`);
            const coverData = await coverRes.json();
            const fileName = coverData.data.attributes.fileName;
            coverUrl = `https://uploads.mangadex.org/covers/${mangaId}/${fileName}`;
        }
        const coverDiv = document.getElementById("cover");
        coverDiv.innerHTML = coverUrl ? `<img src="${coverUrl}">` : "";

        // Chapters
        loadChapters();
    } catch (err) {
        console.error(err);
        document.getElementById("chapters").innerHTML = "Error loading manga.";
    }
}

async function loadChapters() {
    const chaptersDiv = document.getElementById("chapters");
    chaptersDiv.innerHTML = "Loading chapters...";

    let offset = 0;
    const limit = 100; // max allowed by API

    try {
        while (true) {
            const res = await fetch(
                `https://api.mangadex.org/chapter?manga=${mangaId}&translatedLanguage[]=en&order[chapter]=asc&limit=${limit}&offset=${offset}`
            );
            const data = await res.json();

            if (!data.data || data.data.length === 0) break;

            allChapters.push(...data.data);

            // Stop if we've reached the last page
            if (data.data.length < limit) break;

            offset += limit; // move to next page
        }

        if (allChapters.length === 0) {
            chaptersDiv.innerHTML = "No chapters found.";
            return;
        }

        renderChapters(allChapters);

    } catch (err) {
        console.error(err);
        chaptersDiv.innerHTML = "Error loading chapters.";
    }
}


function renderChapters(chapters) {
    const chaptersDiv = document.getElementById("chapters");
    chaptersDiv.innerHTML = ""; // clear previous cards

    chapters.forEach(chapter => {
        const chapNum = chapter.attributes.chapter || "Oneshot";
        const chapTitle = chapter.attributes.title || "";
        const chapterId = chapter.id;

        const div = document.createElement("div");
        div.innerHTML = `Chapter ${chapNum}`;
        div.style.cursor = "pointer";
        div.onclick = () => {
            currentChapterIndex = allChapters.indexOf(chapter);
            readChapter(chapterId, chapNum, chapTitle);
        };

        chaptersDiv.appendChild(div);
    });
}

// Add live search listener
async function readChapter(chapterId, chapNum, chapTitle) {
    const pagesDiv = document.getElementById("pages");
    pagesDiv.innerHTML = "Loading pages...";

    try {
        const res = await fetch(`https://api.mangadex.org/at-home/server/${chapterId}`);
        const data = await res.json();

        const baseUrl = data.baseUrl;
        const hash = data.chapter.hash;
        const files = data.chapter.data;

        pagesDiv.innerHTML = `<h2>Chapter ${chapNum}: ${chapTitle}</h2>`;

        // Track loaded images
        const images = files.map(file => {
            return new Promise(resolve => {
                const img = document.createElement("img");
                img.src = `${baseUrl}/data/${hash}/${file}`;
                img.onload = () => resolve(img);
                img.onerror = () => resolve(img);
                pagesDiv.appendChild(img);
            });
        });

        await Promise.all(images);

        // Add Previous/Next buttons at top and bottom
        createNavButtons(pagesDiv);

        // Scroll to pages div
        pagesDiv.scrollIntoView({ behavior: "smooth" });

    } catch (err) {
        console.error(err);
        pagesDiv.innerHTML = "Error loading pages.";
    }
}

function createNavButtons(pagesDiv) {
    const topNav = document.createElement("div");
    const bottomNav = document.createElement("div");

    [topNav, bottomNav].forEach(nav => {
        nav.style.display = "flex";
        nav.style.justifyContent = "space-between";
        nav.style.margin = "10px 0";
    });

    // Previous button
    const prevBtn = document.createElement("button");
    prevBtn.textContent = "Previous Chapter";
    prevBtn.onclick = () => {
        if (currentChapterIndex > 0) {
            currentChapterIndex--;
            const chap = allChapters[currentChapterIndex];
            readChapter(chap.id, chap.attributes.chapter || "?", chap.attributes.title || "");
        }
    };

    // Next button
    const nextBtn = document.createElement("button");
    nextBtn.textContent = "Next Chapter";
    nextBtn.onclick = () => {
        if (currentChapterIndex < allChapters.length - 1) {
            currentChapterIndex++;
            const chap = allChapters[currentChapterIndex];
            readChapter(chap.id, chap.attributes.chapter || "?", chap.attributes.title || "");
        }
    };

    // Hide buttons if at start or end
    prevBtn.style.visibility = currentChapterIndex === 0 ? "hidden" : "visible";
    nextBtn.style.visibility = currentChapterIndex === allChapters.length - 1 ? "hidden" : "visible";

    topNav.appendChild(prevBtn);
    topNav.appendChild(nextBtn);

    // Bottom buttons (new elements with same handlers)
    const prevBtnBottom = document.createElement("button");
    prevBtnBottom.textContent = "Previous Chapter";
    prevBtnBottom.onclick = prevBtn.onclick;
    prevBtnBottom.style.visibility = prevBtn.style.visibility;

    const nextBtnBottom = document.createElement("button");
    nextBtnBottom.textContent = "Next Chapter";
    nextBtnBottom.onclick = nextBtn.onclick;
    nextBtnBottom.style.visibility = nextBtn.style.visibility;

    bottomNav.appendChild(prevBtnBottom);
    bottomNav.appendChild(nextBtnBottom);

    // Add to pagesDiv
    pagesDiv.prepend(topNav);
    pagesDiv.appendChild(bottomNav);
}

document.getElementById("chapterSearch").addEventListener("input", () => {
    const query = document.getElementById("chapterSearch").value.toLowerCase();
    const filtered = allChapters.filter(ch => {
        const title = ch.attributes.title || "";
        const number = ch.attributes.chapter || "";
        return title.toLowerCase().includes(query) || number.toString().includes(query);
    });
    renderChapters(filtered);
});

loadManga();
