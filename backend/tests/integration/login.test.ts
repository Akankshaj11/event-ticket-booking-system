import request from "supertest";
import jwt from "jsonwebtoken";

import app from "../../src/app";
import User from "../../src/models/User";
import { env } from "../../src/config/env";
import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll
} from "@jest/globals";

import {
  connectTestDatabase,
  clearTestDatabase,
  disconnectTestDatabase,
} from "../helpers/database";

describe("POST /api/auth/login", () => {
  const userData = {
    name: "Test User",
    email: "test@example.com",
    password: "Password123!",
  };

  beforeAll(async () => {
    await connectTestDatabase();
    await User.init();
  });

  beforeEach(async () => {
    await clearTestDatabase();

    const response = await request(app)
      .post("/api/auth/register")
      .send(userData);

    expect(response.status).toBe(201);
  });

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  it("should login successfully with valid credentials", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: userData.email,
        password: userData.password,
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toBeDefined();
    expect(response.body.data.user.email).toBe(userData.email);
  });

  it("should reject an incorrect password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: userData.email,
        password: "WrongPassword123!",
      });

    expect(response.status).toBe(401);
  });

  it("should reject an unregistered email", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "unknown@example.com",
        password: userData.password,
      });

    expect(response.status).toBe(401);
  });

  it("should reject an invalid email format", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "invalid-email",
        password: userData.password,
      });

    expect(response.status).toBe(400);
  });

  it("should reject a missing password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: userData.email,
      });

    expect(response.status).toBe(400);
  });

  it("should reject a missing email", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        password: userData.password,
      });

    expect(response.status).toBe(400);
  });

  it("should support case-insensitive email login", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "TEST@EXAMPLE.COM",
        password: userData.password,
      });

    expect(response.status).toBe(200);
  });

  it("should not expose the password hash", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: userData.email,
        password: userData.password,
      });

    expect(response.status).toBe(200);

    expect(response.body.data.user)
      .not.toHaveProperty("passwordHash");

    expect(response.body.data.user)
      .not.toHaveProperty("password");
  });

  it("should return a valid JWT containing user identity", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: userData.email,
        password: userData.password,
      });

    expect(response.status).toBe(200);

    const decoded = jwt.verify(
      response.body.data.token,
      env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

    const user = await User.findOne({
      email: userData.email,
    });

    expect(decoded).toMatchObject({
      sub: user!._id.toString(),
      role: "USER",
      exp: expect.any(Number),
    });
  });
});