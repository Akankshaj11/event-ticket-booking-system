import type {
  Request,
  Response,
  NextFunction,
} from "express";

import { authorize } from "../../src/middleware/role.middleware";
import { AppError } from "../../src/utils/AppError";
import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
  jest
} from "@jest/globals";

describe("Role Authorization Middleware", () => {
  let req: Request;
  let res: Response;
  let next: jest.Mock;

  beforeEach(() => {
    req = {} as Request;
    res = {} as Response;
    next = jest.fn();
  });

  it("should allow an admin to access an admin route", () => {
    req.user = {
      id: "admin-id",
      role: "ADMIN",
    };

    authorize("ADMIN")(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });

  it("should reject a normal user from an admin route", () => {
    req.user = {
      id: "user-id",
      role: "USER",
    };

    authorize("ADMIN")(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 403,
      })
    );
  });

  it("should reject an unauthenticated request", () => {
    authorize("ADMIN")(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 401,
      })
    );
  });

  it("should allow multiple permitted roles", () => {
    req.user = {
      id: "user-id",
      role: "USER",
    };

    authorize("USER", "ADMIN")(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });

  it("should return an AppError when access is denied", () => {
    req.user = {
      id: "user-id",
      role: "USER",
    };

    authorize("ADMIN")(req, res, next);

    expect(next).toHaveBeenCalledWith(
      expect.any(AppError)
    );
  });
});