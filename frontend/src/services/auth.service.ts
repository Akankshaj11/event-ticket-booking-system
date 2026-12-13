import api from "./api";

import type {
  ApiResponse,
} from "../../types/api.types";

import type {
  User,
  RegisterInput,
  LoginInput,
  LoginResponse,
} from "../../types/auth.types";

export const registerUser = async (
  input: RegisterInput
): Promise<User> => {

  const response = await api.post<
    ApiResponse<User>
  >(
    "/auth/register",
    input
  );

  return response.data.data;
};

export const loginUser = async (
  input: LoginInput
): Promise<LoginResponse> => {

  const response = await api.post<
    ApiResponse<LoginResponse>
  >(
    "/auth/login",
    input
  );

  return response.data.data;
};

export const getCurrentUser = async (): Promise<User> => {

  const response = await api.get<
    ApiResponse<User>
  >("/auth/me");

  return response.data.data;
};