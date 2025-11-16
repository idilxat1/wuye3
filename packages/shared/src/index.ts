export const USER_ROLES = ["SYS_ADMIN", "PROPERTY_ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const RECTIFICATION_STATUS = ["PENDING", "ACCEPTED", "REPORTED", "PASSED", "REJECTED"] as const;
export type RectificationStatus = (typeof RECTIFICATION_STATUS)[number];

export interface ApiResponse<T> {
  data: T;
  meta?: Record<string, unknown>;
  error?: {
    code: string;
    message: string;
  };
}
