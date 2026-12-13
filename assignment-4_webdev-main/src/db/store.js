const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "../../data");
const usersFile = path.join(dataDir, "users.json");
const notesFile = path.join(dataDir, "notes.json");

function ensureFile(file) {
  fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, "[]", "utf8");
}
function read(file) {
  ensureFile(file);
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
function write(file, records) {
  ensureFile(file);
  fs.writeFileSync(file, JSON.stringify(records, null, 2), "utf8");
}

const users = {
  all: () => read(usersFile),
  findByEmail: (email) => read(usersFile).find(u => u.email === email.toLowerCase()),
  findById: (id) => read(usersFile).find(u => u.id === id),
  create: (user) => { const rows = read(usersFile); rows.push(user); write(usersFile, rows); return user; }
};
const notes = {
  allForUser: (userId) => read(notesFile).filter(n => n.userId === userId),
  findOwned: (id, userId) => read(notesFile).find(n => n.id === id && n.userId === userId),
  create: (note) => { const rows = read(notesFile); rows.push(note); write(notesFile, rows); return note; },
  update: (id, userId, changes) => {
    const rows = read(notesFile);
    const index = rows.findIndex(n => n.id === id && n.userId === userId);
    if (index < 0) return null;
    rows[index] = { ...rows[index], ...changes, updatedAt: new Date().toISOString() };
    write(notesFile, rows);
    return rows[index];
  },
  remove: (id, userId) => {
    const rows = read(notesFile);
    const next = rows.filter(n => !(n.id === id && n.userId === userId));
    if (next.length === rows.length) return false;
    write(notesFile, next);
    return true;
  }
};
module.exports = { users, notes };