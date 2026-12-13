import { createContext } from "react";

import type {
  AuthState,
  LoginInput,
  RegisterInput,
  User,
} from "../types/auth.types";

export interface AuthContextType extends AuthState {
  login: (input: LoginInput) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);
