import { CanActivate, ExecutionContext, Injectable, SetMetadata, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { timingSafeEqual } from "node:crypto";

export const PUBLICA = "rota_publica";
/** Rota aberta (ex.: /saude). */
export const Publica = () => SetMetadata(PUBLICA, true);

/** Token do portal e do n8n: cabeçalho X-Portal-Token ou Authorization: Bearer. */
export function tokenValido(recebido: string) {
  const esperado = process.env.PORTAL_API_TOKEN ?? "";
  if (!esperado || !recebido) return false;
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

@Injectable()
export class AcessoGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext) {
    if (this.reflector.getAllAndOverride<boolean>(PUBLICA, [ctx.getHandler(), ctx.getClass()])) return true;
    const req = ctx.switchToHttp().getRequest<Request>();
    const recebido = String(req.headers["x-portal-token"] ?? "") || String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
    if (!tokenValido(recebido.trim())) throw new UnauthorizedException("Token do portal inválido ou ausente.");
    return true;
  }
}
