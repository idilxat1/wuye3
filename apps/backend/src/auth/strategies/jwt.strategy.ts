import { Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import process from "node:process";
import { UserRole } from "@prisma/client";
import { AuthUser } from "../interfaces/auth-user.interface";

interface JwtPayload {
  sub: string;
  username: string;
  role: UserRole;
  companyId?: string | null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET ?? "change-me"
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    return {
      id: payload.sub,
      username: payload.username,
      role: payload.role,
      companyId: payload.companyId ?? null
    };
  }
}
