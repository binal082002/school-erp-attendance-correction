const express = require('express');

const authRoutes = require('./auth.routes');
const teacherRoutes = require('./teacher.routes');
const principalRoutes = require('./principal.routes');

const router = express.Router();

router.get('/', (req, res) => {
  if (!req.session.user) {
    return res.redirect('/login');
  }

  res.redirect(
    req.session.user.role === 'teacher' ? '/teacher' : '/principal'
  );
});

router.use(authRoutes);

router.use('/teacher', teacherRoutes);
router.use('/principal', principalRoutes);

module.exports = router;