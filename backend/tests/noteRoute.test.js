const request = require("supertest");

jest.mock("../routes/userRoute", () => require("express").Router());
jest.mock("../routes/productRoute", () => require("express").Router());
jest.mock("../routes/orderRoute", () => require("express").Router());
jest.mock("../routes/paymentRoute", () => require("express").Router());

const app = require("../app");
const { _resetNotesForTests } = require("../controllers/noteController");

describe("Notes API", () => {
  beforeEach(() => {
    _resetNotesForTests();
  });

  const createNote = (overrides = {}) =>
    request(app)
      .post("/notes")
      .send({
        title: "First note",
        content: "Remember to keep the API simple.",
        ...overrides,
      });

  it("creates a note", async () => {
    const response = await createNote({
      title: "  First note  ",
      content: "  Remember to keep the API simple.  ",
      ignored: "not persisted",
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.note).toMatchObject({
      title: "First note",
      content: "Remember to keep the API simple.",
    });
    expect(response.body.note).toHaveProperty("id");
    expect(response.body.note).toHaveProperty("createdAt");
    expect(response.body.note).toHaveProperty("updatedAt");
    expect(response.body.note).not.toHaveProperty("ignored");
  });

  it("returns notes in insertion order", async () => {
    const first = await createNote({ title: "First" });
    const second = await createNote({ title: "Second" });

    const response = await request(app).get("/notes");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      notes: [
        { id: first.body.note.id, title: "First" },
        { id: second.body.note.id, title: "Second" },
      ],
    });
  });

  it("gets a note by id", async () => {
    const created = await createNote();

    const response = await request(app).get(`/notes/${created.body.note.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      note: {
        id: created.body.note.id,
        title: "First note",
        content: "Remember to keep the API simple.",
      },
    });
  });

  it("updates a note with partial fields", async () => {
    const created = await createNote();

    const response = await request(app)
      .put(`/notes/${created.body.note.id}`)
      .send({ title: "Updated title" });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      note: {
        id: created.body.note.id,
        title: "Updated title",
        content: "Remember to keep the API simple.",
      },
    });
    expect(
      new Date(response.body.note.updatedAt).getTime()
    ).toBeGreaterThanOrEqual(new Date(created.body.note.updatedAt).getTime());
  });

  it("deletes a note", async () => {
    const created = await createNote();

    const response = await request(app).delete(`/notes/${created.body.note.id}`);
    const lookup = await request(app).get(`/notes/${created.body.note.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true });
    expect(lookup.status).toBe(404);
  });

  it("returns validation errors", async () => {
    const missingTitle = await createNote({ title: "   " });
    const created = await createNote();
    const emptyUpdate = await request(app)
      .put(`/notes/${created.body.note.id}`)
      .send({ ignored: "value" });
    const longTitle = await createNote({ title: "a".repeat(121) });

    expect(missingTitle.status).toBe(400);
    expect(missingTitle.body).toEqual({
      success: false,
      message: "Title is required",
    });
    expect(emptyUpdate.status).toBe(400);
    expect(emptyUpdate.body).toEqual({
      success: false,
      message: "Title or content is required",
    });
    expect(longTitle.status).toBe(400);
    expect(longTitle.body).toEqual({
      success: false,
      message: "Title must be 120 characters or less",
    });
  });

  it("returns not found errors for missing notes", async () => {
    const response = await request(app).get("/notes/not-a-real-id");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: "Note not found",
    });
  });
});
