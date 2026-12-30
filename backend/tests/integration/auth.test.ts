import request from "supertest";
import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterEach,
  afterAll,
} from "@jest/globals";

import app from "../../src/app";
import User from "../../src/models/User";
import {
  connectTestDatabase,
  clearTestDatabase,
  disconnectTestDatabase,
} from "../helpers/database";

describe("POST /api/auth/register role handling", () => {
  const originalAdminEmail = process.env.ADMIN_EMAIL;
  const originalAdminEmails = process.env.ADMIN_EMAILS;

  beforeAll(async () => {
    await connectTestDatabase();
    await User.init();
  });

  beforeEach(async () => {
    await clearTestDatabase();
    process.env.ADMIN_EMAIL = "primary-admin@example.com";
    process.env.ADMIN_EMAILS = "second-admin@example.com, third-admin@example.com";
  });

  afterEach(() => {
    if (originalAdminEmail === undefined) {
      delete process.env.ADMIN_EMAIL;
    } else {
      process.env.ADMIN_EMAIL = originalAdminEmail;
    }

    if (originalAdminEmails === undefined) {
      delete process.env.ADMIN_EMAILS;
    } else {
      process.env.ADMIN_EMAILS = originalAdminEmails;
    }
  });

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  it("defaults role to USER when omitted", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Normal User",
        email: "normal@example.com",
        password: "Password123!",
      });

    expect(response.status).toBe(201);
    expect(response.body.data.role).toBe("USER");
  });

  it("allows USER role registration for any valid email", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Regular User",
        email: "regular@example.com",
        password: "Password123!",
        role: "USER",
      });

    expect(response.status).toBe(201);
    expect(response.body.data.role).toBe("USER");
  });

  it("allows ADMIN registration when email matches ADMIN_EMAIL (case-insensitive)", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Primary Admin",
        email: "PRIMARY-ADMIN@EXAMPLE.COM",
        password: "Password123!",
        role: "ADMIN",
      });

    expect(response.status).toBe(201);
    expect(response.body.data.role).toBe("ADMIN");
    expect(response.body.data.email).toBe("primary-admin@example.com");
  });

  it("allows ADMIN registration when email is in ADMIN_EMAILS", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Second Admin",
        email: "second-admin@example.com",
        password: "Password123!",
        role: "ADMIN",
      });

    expect(response.status).toBe(201);
    expect(response.body.data.role).toBe("ADMIN");
  });

  it("rejects ADMIN registration for an unauthorized email with 403", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Unauthorized Admin",
        email: "not-admin@example.com",
        password: "Password123!",
        role: "ADMIN",
      });

    expect(response.status).toBe(403);
    const saved = await User.findOne({ email: "not-admin@example.com" });
    expect(saved).toBeNull();
  });

  it("rejects ADMIN registration when no admin emails are configured", async () => {
    delete process.env.ADMIN_EMAIL;
    delete process.env.ADMIN_EMAILS;

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "No Env Admin",
        email: "primary-admin@example.com",
        password: "Password123!",
        role: "ADMIN",
      });

    expect(response.status).toBe(403);
  });

  it("rejects an invalid role value with 400", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Bad Role",
        email: "badrole@example.com",
        password: "Password123!",
        role: "SUPERADMIN",
      });

    expect(response.status).toBe(400);
  });
});
