import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const email: string | undefined = req.user?.email || req.headers['x-admin-email'];
    const list = (process.env.ADMIN_EMAILS || '')
      .split(',')
      .map(s => s.trim().toLowerCase())
      .filter(Boolean);
    if (email && list.includes(String(email).toLowerCase())) return true;
    throw new ForbiddenException('Admin access required');
  }
}