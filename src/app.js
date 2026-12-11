const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const path = require('path');

const routes = require('./routes');

const app = express();
app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, '../public')));

app.use(session({
  name: 'school_erp_session',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 8 * 60 * 60 * 1000
  }
}));

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.flash = req.session.flash || null;

  delete req.session.flash;

  next();
});

app.use(routes);

app.use((req, res) => {
  res.status(404).render('error', {
    message: 'The page you requested could not be found.'
  });
});

app.use((error, req, res, next) => {
  console.error(error);

  res.status(500).render('error', {
    message: 'Something went wrong. Please try again.'
  });
});

module.exports = app;