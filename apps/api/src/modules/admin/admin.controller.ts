import { Body, Controller, Delete, Get, Param, HttpCode, Inject, Post, Req, UseGuards } from '@nestjs/common';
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

  // Todo exige un token de administrador válido. Es SOLO LECTURA, salvo borrar los contadores de un mes y las palabras clave de un solo uso.
  @Get('stats') @UseGuards(AdminGuard) stats() { return this.admin.stats(); }
  @Get('activity') @UseGuards(AdminGuard) activity() { return this.admin.activity(); }
  @Get('maintenance') @UseGuards(AdminGuard) maintenance() { return this.admin.maintenance(); }
  @Delete('keywords/low-use') @HttpCode(200) @UseGuards(AdminGuard) deleteLowUse() { return this.admin.deleteLowUseKeywords(); }
  @Delete('activity/:month') @HttpCode(200) @UseGuards(AdminGuard) deleteMonth(@Param('month') month: string) { return this.admin.deleteMonth(month); }
}
