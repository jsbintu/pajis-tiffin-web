import { CanActivate, ExecutionContext, Injectable, ForbiddenException, mixin, Type } from '@nestjs/common';

/**
 * Role-based access guard
 * Usage: @UseGuards(RoleGuard(['ADMIN', 'KITCHEN_STAFF']))
 */
export const RoleGuard = (allowedRoles: string[]): Type<CanActivate> => {
  @Injectable()
  class RoleGuardMixin implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
      const req = context.switchToHttp().getRequest();
      const userRole = req.user?.role;
      const userEmail: string | undefined = req.user?.email;

      // Check admin emails first (highest priority)
      const adminEmails = (process.env.ADMIN_EMAILS || '')
        .split(',')
        .map(s => s.trim().toLowerCase())
        .filter(Boolean);
      
      if (userEmail && adminEmails.includes(userEmail.toLowerCase())) {
        return true; // Admins can access everything
      }

      // Check role-based access
      if (userRole && allowedRoles.includes(userRole)) {
        return true;
      }

      throw new ForbiddenException(
        `Access denied. Required roles: ${allowedRoles.join(', ')}`
      );
    }
  }

  return mixin(RoleGuardMixin);
};
