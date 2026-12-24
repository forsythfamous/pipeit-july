const express = require('express');

const app = express();

app.get('/', (req, res) => {
  res.send('Hello from PipeIt! This release was tested, packaged and deployed automatically from a reviewed pull request.');
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Render sets RENDER_GIT_COMMIT to the commit SHA it deployed.
app.get('/version', (req, res) => {
  res.type('text').send(process.env.RENDER_GIT_COMMIT || 'local');
});

function add(a, b) {
  return a + b;
}

module.exports = { app, add };
