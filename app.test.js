const request = require("supertest");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { app } = require("./app");

let tempDir;

beforeEach(() => {
  // Har test ke liye bilkul naya temporary folder (real data safe rahega)
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "portal-test-"));
  process.env.DATA_DIR = tempDir;
});

afterEach(() => {
  // Test ke baad temporary folder clean kar dein
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test("test_valid_submission_is_saved", async () => {
  const res = await request(app)
    .post("/")
    .type("form")
    .send({
      name: "Muzammil Zaman",
      reg_no: "FA23-BSE-051",
      title: "Assignment 1",
      url: "https://github.com/zabiedits147-ai/csc418-lab-midterm",
    });

  expect(res.statusCode).toBe(200);
  expect(res.text).toContain("Submission saved successfully.");
});

test("test_missing_registration_number_is_rejected", async () => {
  const res = await request(app)
    .post("/")
    .type("form")
    .send({
      name: "Muzammil Zaman",
      reg_no: "",
      title: "Assignment 1",
      url: "https://github.com/test/repo",
    });

  expect(res.statusCode).toBe(400);
});

test("test_invalid_url_is_rejected", async () => {
  const res = await request(app)
    .post("/")
    .type("form")
    .send({
      name: "Muzammil Zaman",
      reg_no: "FA23-BSE-051",
      title: "Assignment 1",
      url: "not-a-valid-url",
    });

  expect(res.statusCode).toBe(400);
});
