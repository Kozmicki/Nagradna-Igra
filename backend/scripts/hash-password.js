const readline = require('node:readline');
const bcrypt = require('bcryptjs');

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('Pokrenite ovu naredbu u interaktivnom terminalu.');
  process.exit(1);
}

const input = readline.createInterface({ input: process.stdin, output: process.stdout });
const originalWrite = process.stdout.write.bind(process.stdout);
let password = '';

process.stdout.write = (chunk, ...args) => {
  const text = String(chunk);
  if (text.includes('Lozinka administratora:')) {
    return originalWrite(text, ...args);
  }
  return originalWrite(text.replace(/[^\r\n]/g, '*'), ...args);
};

input.question('Lozinka administratora: ', async value => {
  password = value;
  input.close();
  process.stdout.write = originalWrite;
  if (password.length < 12) {
    console.error('Lozinka mora imati najmanje 12 znakova.');
    process.exitCode = 1;
    return;
  }
  try {
    console.log(await bcrypt.hash(password, 12));
  } catch (error) {
    console.error('Hashiranje lozinke nije uspjelo:', error.message);
    process.exitCode = 1;
  }
});

input.on('close', () => {
  if (process.stdin.isTTY) process.stdout.write('\n');
});
