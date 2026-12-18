import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module";

const UI = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.34.1";

/** Monta a aplicação Nest (servidor local e função da Vercel). */
export async function criarApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ["error", "warn"] });
  app.useBodyParser("json", { limit: "1mb" });
  app.enableCors({ origin: false });
  app.disable("x-powered-by");

  const config = new DocumentBuilder()
    .setTitle("API do Portal Essense")
    .setDescription(
      "Backend do Portal da Equipe e do assistente do WhatsApp (NestJS + Prisma).\n\n" +
        "**Como testar:** clique em **Authorize** e cole o `PORTAL_API_TOKEN` no campo *portal* (cabeçalho `X-Portal-Token`).\n\n" +
        "A aba **Organização** é uma árvore de pastas: cada pasta tem o conhecimento da IA, as mensagens do WhatsApp e quem responde. " +
        "O n8n chama `POST /whatsapp/etapa` a cada mensagem e a IA só recebe o contexto da pasta em que o cliente está.",
    )
    .setVersion("1.0")
    .addApiKey({ type: "apiKey", in: "header", name: "X-Portal-Token", description: "PORTAL_API_TOKEN" }, "portal")
    .build();
  SwaggerModule.setup("/", app, SwaggerModule.createDocument(app, config), {
    jsonDocumentUrl: "openapi.json",
    customSiteTitle: "API do Portal Essense",
    customCssUrl: `${UI}/swagger-ui.css`,
    customJs: [`${UI}/swagger-ui-bundle.js`, `${UI}/swagger-ui-standalone-preset.js`],
    swaggerOptions: { persistAuthorization: true, docExpansion: "none" },
  });

  await app.init();
  return app;
}
