import { Body, Controller, Get, HttpCode, Inject, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AdminAuthService, AdminGuard } from '../../common/admin-auth';
import { AdminService } from './admin.service';

@Controller('admin')
export class AdminController {
  constructor(@Inject(AdminService) private admin: AdminService, @Inject(AdminAuthService) private auth: AdminAuthService) {}

  /** Credenciales del administrador -> token de sesión. Tiene límite de intentos por IP. */
  @Post('login') @HttpCode(200)
  login(@Req() req: Request, @Body() b: { email?: unknown; password?: unknown }) {
    return this.auth.login(b?.email, b?.password, req.ip ?? 'anon');
  }

  // Todo lo demás es SOLO LECTURA y exige un token de administrador válido.
  @Get('stats') @UseGuards(AdminGuard) stats() { return this.admin.stats(); }
  @Get('activity') @UseGuards(AdminGuard) activity(@Query('days') days?: string) { return this.admin.activity(days); }
}
