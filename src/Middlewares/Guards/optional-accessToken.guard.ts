import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { extractAccessToken } from './JWTokens.dto';
import { accessTokenPayload } from '../../Modules/Adapters/JWT/tokens.dto';

@Injectable()
export class OptionalUserAuthGuard implements CanActivate {
  constructor(private jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const authHeader = request.headers['authorization'];
    if (!authHeader) {
      return true;
    }

    const token = extractAccessToken(request);
    let payload: accessTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<accessTokenPayload>(token);
    } catch {
      throw new UnauthorizedException();
    }
    if (!payload.userId) {
      throw new UnauthorizedException();
    }
    request.params.userId = payload.userId;
    return true;
  }
}
