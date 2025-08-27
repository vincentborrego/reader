let searchTimeout = null;

document.getElementById("searchInput").addEventListener("input", () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(searchManga, 500);
});

async function searchManga() {
    const query = document.getElementById("searchInput").value.trim();
    const resultsDiv = document.getElementById("results");
    resultsDiv.innerHTML = "";

    if (!query) return;

    resultsDiv.innerHTML = "Searching...";

    try {
        const res = await fetch(`https://api.mangadex.org/manga?title=${encodeURIComponent(query)}`);
        const data = await res.json();

        if (!data.data || data.data.length === 0) {
            resultsDiv.innerHTML = "No results found.";
            return;
        }

        resultsDiv.innerHTML = "";

        for (const manga of data.data) {
            const title = manga.attributes.title.en || "No English title";
            const mangaId = manga.id;

            // Find cover
            const coverRel = manga.relationships.find(rel => rel.type === "cover_art");
            let coverUrl = "";
            if (coverRel) {
                const coverRes = await fetch(`https://api.mangadex.org/cover/${coverRel.id}`);
                const coverData = await coverRes.json();
                const fileName = coverData.data.attributes.fileName;
                coverUrl = `https://uploads.mangadex.org/covers/${mangaId}/${fileName}`;
            }

            const div = document.createElement("div");
            div.innerHTML = `
            <img src="${coverUrl}" width="120">
            <h3>${title}</h3>
          `;
            div.onclick = () => {
                // Go to manga page with query param
                window.location.href = `/manga/?id=${mangaId}`;
            };
            resultsDiv.appendChild(div);
        }
    } catch (err) {
        console.error(err);
        resultsDiv.innerHTML = "Error fetching results.";
    }
}
