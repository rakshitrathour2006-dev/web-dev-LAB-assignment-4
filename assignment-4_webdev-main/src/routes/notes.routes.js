const express = require("express");
const { randomUUID } = require("crypto");
const { authenticate, authorize } = require("../middleware/auth");
const { notes } = require("../db/store");

const router = express.Router();
router.use(authenticate);

router.get("/", (req, res) => res.json({ notes: notes.allForUser(req.user.id) }));

router.post("/", (req, res) => {
  const { title, content } = req.body || {};
  if (!title || !content) return res.status(400).json({ error: "title and content are required." });
  const now = new Date().toISOString();
  const note = {
    id: randomUUID(), userId: req.user.id,
    title: String(title).trim(), content: String(content),
    createdAt: now, updatedAt: now
  };
  notes.create(note);
  res.status(201).json({ message: "Note created.", note });
});

router.get("/:id", (req, res) => {
  const note = notes.findOwned(req.params.id, req.user.id);
  if (!note) return res.status(404).json({ error: "Note not found." });
  res.json({ note });
});

router.put("/:id", (req, res) => {
  const { title, content } = req.body || {};
  if (title === undefined && content === undefined) {
    return res.status(400).json({ error: "Provide title or content to update." });
  }
  const changes = {};
  if (title !== undefined) {
    if (!String(title).trim()) return res.status(400).json({ error: "title cannot be empty." });
    changes.title = String(title).trim();
  }
  if (content !== undefined) changes.content = String(content);
  const note = notes.update(req.params.id, req.user.id, changes);
  if (!note) return res.status(404).json({ error: "Note not found." });
  res.json({ message: "Note updated.", note });
});

router.delete("/:id", (req, res) => {
  if (!notes.remove(req.params.id, req.user.id)) return res.status(404).json({ error: "Note not found." });
  res.json({ message: "Note deleted." });
});

// RBAC demonstration endpoint: only an admin can view the user directory.
router.get("/admin/user-count", authorize("admin"), (_req, res) => {
  const { users } = require("../db/store");
  res.json({ totalUsers: users.all().length });
});

module.exports = router;