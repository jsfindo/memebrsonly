const express = require('express');
const session = require('express-session');
const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require('bcrypt');
const { membersPool, messagesPool } = require('./config/database');
const authRouter = require('./routes/authRouter');

const app = express();

// 1. View Engine Setup
app.set('view engine', 'ejs');

// 2. Parsers & Static Files Middleware
app.use(express.urlencoded({ extended: false }));
app.use(express.static('public'));

// 3. Session Configuration
app.use(session({
  secret: 'your_secret_session_key', // Consider moving this to your .env file later
  resave: false,
  saveUninitialized: false
}));

// 4. Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// 5. Passport Strategy Configuration (Authentication)
passport.use(new LocalStrategy(async (username, password, done) => {
  try {
    const { rows } = await membersPool.query('SELECT * FROM users WHERE username = $1', [username]);
    const user = rows[0];

    if (!user) {
      return done(null, false, { message: "Incorrect username" });
    }
    
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return done(null, false, { message: "Incorrect password" });
    }
    
    return done(null, user);
  } catch(err) {
    return done(err);
  }
}));

// 6. Passport Session Serialization
passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const { rows } = await membersPool.query('SELECT * FROM users WHERE id = $1', [id]);
    const user = rows[0]; // CRITICAL: Extract the first user row object, not the whole array!
    done(null, user);
  } catch(err) {
    done(err);
  }
});
// 7. Global Template Variables (Must run BEFORE mounting routers)
app.use((req, res, next) => {
  res.locals.currentUser = req.user || null;
  next();
});

// 8. Application Routes
app.use('/', authRouter);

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

// 1. GET Route: Renders the page containing your HTML form
app.get('/create-message', (req, res) => {
  if (!req.isAuthenticated()) {
    return res.redirect('/login');
  }
  res.render('create-message', { title: 'New Post' }); // Make sure views/create-message.ejs exists!
});

// 2. POST Route: Processes the form data when the user clicks submit
app.post('/create-message', async (req, res, next) => {
  if (!req.isAuthenticated()) {
    return res.status(401).send('You must be logged in to post.');
  }

  // Match these exactly with the "name" attributes in your EJS form
  const { title, text } = req.body;
  const username = req.user.username; 

  try {
    await messagesPool.query(
      'INSERT INTO posts (title, text, username) VALUES ($1, $2, $3)',
      [title, text, username]
    );
    res.redirect('/');
  } catch (err) {
    next(err);
  }
});


// 9. Start Server
const PORT = 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
