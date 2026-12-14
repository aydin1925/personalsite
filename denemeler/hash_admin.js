// denemeler/hash_admin.js
// bcrypt ile bir sifreyi hash'ler ve ekrana yazar

const bcrypt = require('bcrypt');

async function main() {
  const sifre = '123456';           // ← degistirmek istersen degistir
  const saltRounds = 10;            // ← guclulugu (10 standart, iyi denge)

  const hash = await bcrypt.hash(sifre, saltRounds);
  console.log('Girilen sifre:', sifre);
  console.log('Hash sonucu :', hash);
}

main();