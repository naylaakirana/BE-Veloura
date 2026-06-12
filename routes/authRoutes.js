const express = require('express');
const router = express.Router();

const {
  register,
  login
} = require('../controllers/authController');


// Flow singkat:
// - POST /register: simpan user baru (password di-hash)
// - POST /login: cek password -> bikin JWT -> balikin token

router.post('/register', register);
router.post('/login', login);


module.exports = router;

