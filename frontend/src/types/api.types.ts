export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: ValidationError[];
}

export interface HealthResponse {
  success: boolean;
  status: "healthy" | "unhealthy";
  database: "connected" | "disconnected";
  timestamp: string;
}