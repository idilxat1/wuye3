export class TokenResponseDto {
  accessToken!: string;
  refreshToken!: string;
  expiresIn!: number;
  user: {
    id: string;
    username: string;
    role: string;
    companyId?: string | null;
  } = {
    id: "",
    username: "",
    role: "",
    companyId: null
  };
}
