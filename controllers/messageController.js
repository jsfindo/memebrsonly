// 1. GET Route: Render the form page
app.get('/create-message', (req, res) => {
  // If the user isn't logged in, redirect them to log in first
  if (!req.isAuthenticated()) {
    return res.redirect('/login');
  }
  res.render('create-message', { title: 'New Post' });
});

// 2. POST Route: Process form submission and save to the database
app.get('/create-message', (req, res) => {
  if (!req.isAuthenticated()) return res.redirect('/login');
  res.render('create-message', { title: 'New Post' });
});

app.post('/create-message', async (req, res, next) => {
  // Guard clause to protect the route
  if (!req.isAuthenticated()) {
    return res.status(401).send('You must be logged in to post.');
  }

  // Extract the title and text using the "name" attributes from your HTML form
  const { title, text } = req.body;
  
  // Extract the current logged-in user's username via Passport.js
  const username = req.user.username; 

  try {
    // Insert the post records directly into the 'posts' table inside your messages database
    await messagesPool.query(
      'INSERT INTO posts (title, text, username) VALUES ($1, $2, $3)',
      [title, text, username]
    );

    // After successfully inserting, redirect the user back to the homepage feed
    res.redirect('/');
  } catch (err) {
    console.error('Error inserting post into database:', err);
    next(err);
  }
});
