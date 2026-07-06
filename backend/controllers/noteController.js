const { v4: uuidv4 } = require("uuid");
const asyncErrorHandler = require("../middlewares/helpers/asyncErrorHandler");

const TITLE_MAX_LENGTH = 120;
const CONTENT_MAX_LENGTH = 5000;

const notes = [];

const errorResponse = (res, statusCode, message) =>
  res.status(statusCode).json({
    success: false,
    message,
  });

const validateTextField = (value, fieldName, maxLength) => {
  if (typeof value !== "string") {
    return {
      error: `${fieldName} is required`,
    };
  }

  const trimmedValue = value.trim();

  if (!trimmedValue) {
    return {
      error: `${fieldName} is required`,
    };
  }

  if (trimmedValue.length > maxLength) {
    return {
      error: `${fieldName} must be ${maxLength} characters or less`,
    };
  }

  return {
    value: trimmedValue,
  };
};

const findNoteIndex = (id) => notes.findIndex((note) => note.id === id);

exports.createNote = asyncErrorHandler(async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const title = validateTextField(body.title, "Title", TITLE_MAX_LENGTH);
  if (title.error) {
    return errorResponse(res, 400, title.error);
  }

  const content = validateTextField(
    body.content,
    "Content",
    CONTENT_MAX_LENGTH
  );
  if (content.error) {
    return errorResponse(res, 400, content.error);
  }

  const now = new Date().toISOString();
  const note = {
    id: uuidv4(),
    title: title.value,
    content: content.value,
    createdAt: now,
    updatedAt: now,
  };

  notes.push(note);

  res.status(201).json({
    success: true,
    note,
  });
});

exports.getAllNotes = asyncErrorHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    notes,
  });
});

exports.getNoteDetails = asyncErrorHandler(async (req, res) => {
  const note = notes.find((storedNote) => storedNote.id === req.params.id);

  if (!note) {
    return errorResponse(res, 404, "Note not found");
  }

  res.status(200).json({
    success: true,
    note,
  });
});

exports.updateNote = asyncErrorHandler(async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const noteIndex = findNoteIndex(req.params.id);

  if (noteIndex === -1) {
    return errorResponse(res, 404, "Note not found");
  }

  const hasTitle = Object.prototype.hasOwnProperty.call(body, "title");
  const hasContent = Object.prototype.hasOwnProperty.call(body, "content");

  if (!hasTitle && !hasContent) {
    return errorResponse(res, 400, "Title or content is required");
  }

  const updates = {};

  if (hasTitle) {
    const title = validateTextField(body.title, "Title", TITLE_MAX_LENGTH);
    if (title.error) {
      return errorResponse(res, 400, title.error);
    }
    updates.title = title.value;
  }

  if (hasContent) {
    const content = validateTextField(
      body.content,
      "Content",
      CONTENT_MAX_LENGTH
    );
    if (content.error) {
      return errorResponse(res, 400, content.error);
    }
    updates.content = content.value;
  }

  const note = {
    ...notes[noteIndex],
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  notes[noteIndex] = note;

  res.status(200).json({
    success: true,
    note,
  });
});

exports.deleteNote = asyncErrorHandler(async (req, res) => {
  const noteIndex = findNoteIndex(req.params.id);

  if (noteIndex === -1) {
    return errorResponse(res, 404, "Note not found");
  }

  notes.splice(noteIndex, 1);

  res.status(200).json({
    success: true,
  });
});

exports._resetNotesForTests = () => {
  notes.splice(0, notes.length);
};
