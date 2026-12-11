const bcrypt = require('bcryptjs');
const userModel = require('../models/user.model');

async function showLogin(req, res) {
  res.render('login', { error: null });
}

async function login(req, res, next) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    const user = await userModel.findByEmail(email);

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).render('login', {
        error: 'Email or password is incorrect.'
      });
    }

    req.session.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      school_id: user.school_id
    };

    res.redirect(user.role === 'teacher' ? '/teacher' : '/principal');
  } catch (error) {
    next(error);
  }
}

function logout(req, res, next) {
  req.session.destroy(error => {
    if (error) return next(error);
    res.redirect('/login');
  });
}

module.exports = {
  showLogin,
  login,
  logout
};