const express = require("express");
const {
  createNote,
  getAllNotes,
  getNoteDetails,
  updateNote,
  deleteNote,
} = require("../controllers/noteController");

const router = express.Router();

router.route("/notes").post(createNote).get(getAllNotes);
router.route("/notes/:id").get(getNoteDetails).put(updateNote).delete(deleteNote);

module.exports = router;
