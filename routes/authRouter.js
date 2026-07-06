const express = require('express');
const router = express.Router();
const passport = require('passport');
const bcrypt = require('bcrypt');
const { membersPool } = require('../config/database'); // Adjust path based on your folder

// 1. GET Signup Page
router.get('/signup', (req, res) => {
  res.render('signup', { title: 'Sign Up' });
});

// 2. POST Signup Request
router.post('/signup', async (req, res, next) => {
  const { username, password } = req.body;
  try {
    const userCheck = await membersPool.query('SELECT * FROM users WHERE username = $1', [username]);
    if (userCheck.rows.length > 0) {
      return res.status(400).send('Username is already taken.');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUserResult = await membersPool.query(
      'INSERT INTO users (username, password, membership_status) VALUES ($1, $2, $3) RETURNING *',
      [username, hashedPassword, false]
    );
    
    const newUser = newUserResult.rows[0];

    req.login(newUser, (err) => {
      if (err) return next(err);
      return res.redirect('/');
    });
  } catch (err) {
    next(err);
  }
});

// 3. GET Login Page
router.get('/login', (req, res) => {
  res.render('login', { title: 'Log In' });
});

// 4. POST Login Request (PUT IT HERE)
// Passport.js handles the password verification automatically using your LocalStrategy!
router.post('/login', passport.authenticate('local', {
  successRedirect: '/',      // Where to send the user if login succeeds
  failureRedirect: '/login', // Where to send them back if login fails
}));

// 5. GET Logout Request
router.get('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    res.redirect('/');
  });
});

const SECRET_PASSCODE = 'hunter2'; // Change this to your preferred code

// 1. GET Route: Render the passcode form page
router.get('/join', (req, res) => {
  if (!req.isAuthenticated()) {
    return res.redirect('/login');
  }
  res.render('join', { title: 'Join the Club', error: null });
});

// 2. POST Route: Process passcode and update user session
router.post('/join', async (req, res, next) => {
  if (!req.isAuthenticated()) {
    return res.redirect('/login');
  }

  const { passcode } = req.body; 

  if (passcode === SECRET_PASSCODE) {
    try {
      // Update the status to true inside PostgreSQL
      await membersPool.query(
        'UPDATE users SET membership_status = true WHERE id = $1',
        [req.user.id]
      );

      // CRITICAL: Manually update the live session memory so EJS notices the change immediately
      req.user.membership_status = true;

      // Save the updated session data to the session store
      req.session.save((err) => {
        if (err) return next(err);
        // Redirect to a brand new success landing page
        res.redirect('/join-success');
      });

    } catch (err) {
      return next(err);
    }
  } else {
    // Re-render the form page and pass an explicit error message
    res.render('join', { title: 'Join the Club', error: 'Incorrect passcode! The gate remains locked.' });
  }
});

// 3. GET Route: Display the confirmation page
router.get('/join-success', (req, res) => {
  if (!req.isAuthenticated() || !req.user.membership_status) {
    return res.redirect('/');
  }
  res.render('join-success', { title: 'Welcome to the Club!' });
});


module.exports = router;
