import request from "supertest";
import jwt from "jsonwebtoken";

import app from "../../src/app";
import User from "../../src/models/User";
import { env } from "../../src/config/env";

import {
  connectTestDatabase,
  clearTestDatabase,
  disconnectTestDatabase,
} from "../helpers/database";

import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll
} from "@jest/globals";

describe("JWT Authentication", () => {
  let token: string;
  let userId: string;

  beforeAll(async () => {
    await connectTestDatabase();
    await User.init();
  });

  beforeEach(async () => {
    await clearTestDatabase();

    // Register a test user
    const registration = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "Password123!",
      });

    expect(registration.status).toBe(201);

    userId = registration.body.data.id;

    // Login and retrieve JWT
    const login = await request(app)
      .post("/api/auth/login")
      .send({
        email: "test@example.com",
        password: "Password123!",
      });

    expect(login.status).toBe(200);

    token = login.body.data.token;
  });

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  // Test 1: Valid JWT
  it("should allow access with a valid JWT token", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(userId);

    expect(response.body.data.email)
      .toBe("test@example.com");

    expect(response.body.data)
      .not.toHaveProperty("passwordHash");
  });

  // Test 2: Missing token
  it("should reject requests without a token", async () => {
    const response = await request(app)
      .get("/api/auth/me");

    expect(response.status).toBe(401);
  });

  // Test 3: Invalid token
  it("should reject an invalid token", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  // Test 4: Incorrect authorization format
  it("should reject an incorrect authorization format", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Basic ${token}`);

    expect(response.status).toBe(401);
  });

  // Test 5: Expired token
  it("should reject an expired JWT token", async () => {
    const expiredToken = jwt.sign(
      {
        role: "USER",
      },
      env.JWT_SECRET,
      {
        subject: userId,
        expiresIn: -10,
        algorithm: "HS256",
      }
    );

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${expiredToken}`);

    expect(response.status).toBe(401);
  });

  // Test 6: Token signed with incorrect secret
  it("should reject a token signed with a different secret", async () => {
    const invalidToken = jwt.sign(
      {
        role: "USER",
      },
      "incorrect-secret-for-testing",
      {
        subject: userId,
        expiresIn: "1h",
        algorithm: "HS256",
      }
    );

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${invalidToken}`);

    expect(response.status).toBe(401);
  });

  // Test 7: Deleted user
  it("should reject a token belonging to a deleted user", async () => {
    await User.findByIdAndDelete(userId);

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
  });
});