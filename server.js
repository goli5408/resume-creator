'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

const BULLETS_PATH  = path.join(__dirname, 'data', 'bullets.json');
const TAXONOMY_PATH = path.join(__dirname, 'data', 'taxonomy.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── helpers ───────────────────────────────────────────────────────────────────

function readBullets() {
  return JSON.parse(fs.readFileSync(BULLETS_PATH, 'utf8'));
}

function writeBullets(data) {
  fs.writeFileSync(BULLETS_PATH, JSON.stringify(data, null, 2));
}

// ── routes ────────────────────────────────────────────────────────────────────

// GET all bullets
app.get('/api/bullets', (req, res) => {
  try {
    res.json(readBullets());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET taxonomy
app.get('/api/taxonomy', (req, res) => {
  try {
    res.json(JSON.parse(fs.readFileSync(TAXONOMY_PATH, 'utf8')));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST new bullet
app.post('/api/bullets', (req, res) => {
  try {
    const bullets = readBullets();
    const bullet = {
      id: `bullet-${Date.now()}`,
      ...req.body,
      tags: req.body.tags || {
        roles: [], functions: [], skills: [],
        evidence: 'qualitative', scope: 'org', context: []
      }
    };
    bullets.push(bullet);
    writeBullets(bullets);
    res.status(201).json(bullet);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update bullet
app.put('/api/bullets/:id', (req, res) => {
  try {
    const bullets = readBullets();
    const idx = bullets.findIndex(b => b.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Not found' });
    bullets[idx] = { ...bullets[idx], ...req.body, id: req.params.id };
    writeBullets(bullets);
    res.json(bullets[idx]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE bullet
app.delete('/api/bullets/:id', (req, res) => {
  try {
    const bullets = readBullets();
    const filtered = bullets.filter(b => b.id !== req.params.id);
    if (filtered.length === bullets.length) return res.status(404).json({ error: 'Not found' });
    writeBullets(filtered);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── start ─────────────────────────────────────────────────────────────────────

app.listen(PORT, async () => {
  const url = `http://localhost:${PORT}`;
  console.log(`\n⚡ ResumeForge running at ${url}\n`);
  try {
    const open = (await import('open')).default;
    await open(url);
  } catch {
    console.log(`Open your browser at: ${url}`);
  }
});
