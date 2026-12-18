import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AcessoGuard } from "./comum/acesso";
import { PrismaService } from "./comum/prisma.service";
import { GeralController } from "./geral/geral.controller";
import { PastasController } from "./pastas/pastas.controller";
import { PastasService } from "./pastas/pastas.service";
import { PedidosController } from "./pedidos/pedidos.controller";
import { EtapaService } from "./whatsapp/etapa.service";
import { WhatsappController } from "./whatsapp/whatsapp.controller";

@Module({
  controllers: [GeralController, PastasController, WhatsappController, PedidosController],
  providers: [PrismaService, PastasService, EtapaService, { provide: APP_GUARD, useClass: AcessoGuard }],
})
export class AppModule {}
