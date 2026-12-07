const express = require('express');
const path = require('path');

const app = express(); // Express is a node JS web-server framework.
const port = 3000;

app.use(express.static(path.join(__dirname, 'public')));

app.listen(port, () => {
  console.log(`Class Calendar running at http://localhost:${port}`);
});
