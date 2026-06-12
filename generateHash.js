const bcrypt = require('bcrypt');

// Script util buat generate hash password.
// Ini sifatnya sekali jalan: cocoknya buat bikin hash admin123, terus nanti hash-nya kamu simpan di DB.
bcrypt.hash('admin123', 10).then(hash => {
  console.log(hash);
});



