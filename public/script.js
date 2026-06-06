const bookTitleInput = document.getElementById('bookTitle');
const coverPreview = document.getElementById('coverPreview');
const coverPlaceholder = document.getElementById('coverPlaceholder');
let coverTimeout;

function setCoverPreview(url, title) {
  if (url) {
    coverPreview.src = url;
    coverPreview.alt = `Book cover for ${title}`;
    coverPreview.hidden = false;
    coverPlaceholder.hidden = true;
  } else {
    coverPreview.hidden = true;
    coverPlaceholder.hidden = false;
    coverPlaceholder.textContent = title ? 'No cover found for that book.' : 'No preview yet';
  }
}

async function fetchCover(title) {
  if (!title || title.trim().length < 2) {
    setCoverPreview(null, null);
    return;
  }

  coverPlaceholder.textContent = 'Searching for cover…';
  coverPlaceholder.hidden = false;
  coverPreview.hidden = true;

  try {
    const response = await fetch(`/api/cover?title=${encodeURIComponent(title)}`);
    const data = await response.json();
    if (response.ok && data.cover) {
      setCoverPreview(data.cover, data.title || title);
    } else {
      setCoverPreview(null, title);
    }
  } catch (err) {
    console.error('Cover preview failed:', err);
    coverPlaceholder.textContent = 'Unable to load cover preview.';
  }
}

if (bookTitleInput) {
  bookTitleInput.addEventListener('input', () => {
    clearTimeout(coverTimeout);
    coverTimeout = setTimeout(() => fetchCover(bookTitleInput.value), 500);
  });
}
