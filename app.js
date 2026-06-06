import express from 'express';
import pg from 'pg';
import axios from 'axios';

const pd = new pg.Client({
    user: 'postgres',
    host: 'localhost',
    database: 'world',
    password: 'emmy',
    port: 5432,
});

const app = express();
const PORT = 3000;

let dbConnected = false;
pd.connect()
    .then(() => {
        dbConnected = true;
        console.log('Connected to Postgres');
    })
    .catch(err => {
        console.error('Failed to connect to Postgres:', err);
        dbConnected = false;
    });

app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// simple method-override: check for _method in POST bodies
app.use((req, res, next) => {
    if (req.body && req.body._method) {
        req.method = req.body._method.toUpperCase();
        delete req.body._method;
    }
    next();
});

app.set('view engine', 'ejs');

app.get('/', async(req, res)=>{
    if (!dbConnected) return res.status(503).send('Database unavailable');
    try {
        const results = await pd.query('SELECT * FROM notes ORDER BY created_at DESC');
        res.render('index', { notes: results.rows });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error occurred while fetching notes');
    }
})

// GET /api/cover?title=...  -> returns a cover image URL (uses Google Books)
app.get('/api/cover', async (req, res) => {
    const { title } = req.query;
    if (!title) return res.status(400).json({ error: 'Missing title query parameter' });

    try {
        const resp = await axios.get('https://www.googleapis.com/books/v1/volumes', {
            params: { q: `intitle:${title}`, maxResults: 1 },
            timeout: 5000,
        });
        const item = resp.data.items && resp.data.items[0];
        const image = item && item.volumeInfo && (item.volumeInfo.imageLinks && (item.volumeInfo.imageLinks.thumbnail || item.volumeInfo.imageLinks.smallThumbnail));
        return res.json({ cover: image || null, title: item && item.volumeInfo && item.volumeInfo.title });
    } catch (err) {
        console.error('Google Books lookup failed, falling back to OpenLibrary:', err.message || err);
        // fallback to Open Library Search
        try {
            const ol = await axios.get('https://openlibrary.org/search.json', { params: { title, limit: 1 }, timeout: 5000 });
            const doc = ol.data && ol.data.docs && ol.data.docs[0];
            if (doc) {
                const coverId = doc.cover_i;
                const cover = coverId ? `https://covers.openlibrary.org/b/id/${coverId}-M.jpg` : null;
                return res.json({ cover, title: doc.title });
            }
            return res.json({ cover: null, title: null });
        } catch (err2) {
            console.error('OpenLibrary fallback failed:', err2.message || err2);
            return res.status(500).json({ error: 'Failed to fetch cover' });
        }
    }
});

app.post('/notes',async(req,res)=>{
    if (!dbConnected) return res.status(503).send('Database unavailable');
    const {topic, content} = req.body;
    try {
        await pd.query('INSERT INTO notes (topic, content) VALUES ($1, $2)', [topic, content]);
        res.redirect('/');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error occurred while saving note');
    }
})
app.put('/notes/:id', async (req, res) => {
    if (!dbConnected) return res.status(503).send('Database unavailable');
    const { topic, content } = req.body;
    try {
        await pd.query('UPDATE notes SET topic = $1, content = $2 WHERE id = $3', [
            topic,
            content,
            req.params.id,
        ]);
        if (req.headers.accept && req.headers.accept.includes('application/json')) return res.sendStatus(200);
        return res.redirect('/');
    } catch (err) {
        console.error(err);
        return res.status(500).send('Error occurred while updating note');
    }
});

app.delete('/notes/:id', async(req,res)=>{
        if (!dbConnected) return res.status(503).send('Database unavailable');
        try {
            await pd.query('DELETE FROM notes WHERE id = $1', [req.params.id]);
            if (req.headers.accept && req.headers.accept.includes('application/json')) return res.sendStatus(200);
            return res.redirect('/');
        } catch (err) {
            console.error(err);
            return res.status(500).send('Error occurred while deleting note');
        }
})

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});