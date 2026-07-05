const express = require('express');
const { membersPool, messagesPool } = require('./config/db');

const app = express();
app.set('view engine', 'ejs');

app.get('/', async (req, res) => {
  try {
    // Fetch users from the members database
    const membersResult = await membersPool.query('SELECT * FROM users');
    
    // Fetch messages from the messages database
    const messagesResult = await messagesPool.query('SELECT * FROM posts ORDER BY timestamp DESC');

    res.render('index', {
      users: membersResult.rows,
      messages: messagesResult.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('An error occurred while fetching data.');
  }
});

app.listen(3000, () => console.log('Server running on port 3000'));