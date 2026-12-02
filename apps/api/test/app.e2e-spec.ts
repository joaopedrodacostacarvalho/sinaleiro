import { INestApplication } from '@nestjs/common';
import {
  Sentido,
  StatusEstacao,
  StatusLinha,
  StatusTrem,
  TipoConfirmacao,
  TipoReporte,
} from '@sinaleiro/types/enums';
import { Usuario } from '../src/usuarios/entities/usuario.entity.js';
import { Reporte } from '../src/reportes/entities/reporte.entity.js';
import { CacheService } from '../src/common/cache/cache.service.js';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  criarAppE2E,
  criarTokenTeste,
  limparDadosTransacionais,
} from './e2e-setup.js';

interface LinhaResponse {
  id: number;
  nome: string;
  cor: string;
}

interface EstacaoResponse {
  id: number;
  nome: string;
  latitude: number;
  longitude: number;
  linha_id: number;
}

interface EstacaoProximaResponse {
  estacao: EstacaoResponse;
  distancia_metros: number;
  na_estacao: boolean;
  fora_de_alcance: boolean;
}

interface MapaResponse {
  atualizado_em: string;
  linhas: LinhaResponse[];
  estacoes: EstacaoResponse[];
  trens: TremMapaResponse[];
}

interface PerfilResponse {
  usuario: {
    id: string;
    firebase_uid: string;
    nome: string;
    email: string;
    reputacao: number;
  };
  peso: number;
}

interface ErroResponse {
  statusCode: number;
  error: string;
  message: string | string[];
  timestamp: string;
  path: string;
  details?: Record<string, unknown>;
}

interface TremMapaResponse {
  id: string;
  linha_id: number;
  sentido: Sentido;
  id_vagao: string | null;
  status_efetivo: {
    status: StatusTrem;
    confianca: number;
    estacao_id: number | null;
    atualizado_em: string;
  };
}

interface MapaResponse {
  atualizado_em: string;
  linhas: LinhaResponse[];
  estacoes: EstacaoResponse[];
  trens: TremMapaResponse[];
}

describe('Sinaleiro API (E2E)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let estacaoRecife: EstacaoResponse;
  let estacaoJoanaBezerra: EstacaoResponse;

  beforeAll(async () => {
    const setup = await criarAppE2E();
    app = setup.app;
    dataSource = setup.dataSource;

    const resEstacoes = await request(app.getHttpServer())
      .get('/v1/estacoes')
      .expect(200);

    const estacoes = resEstacoes.body as EstacaoResponse[];
    estacaoRecife =
      estacoes.find((e) => e.nome.toLowerCase().includes('recife')) ??
      estacoes[0];
    estacaoJoanaBezerra =
      estacoes.find(
        (e) =>
          e.linha_id === estacaoRecife.linha_id && e.id !== estacaoRecife.id,
      ) ?? estacoes[1];
  });

  beforeEach(async () => {
    await limparDadosTransacionais(dataSource, app);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('Catálogo Metrorec e Mapa agregado', () => {
    it('GET /mapa retorna linhas e estações populadas pelas migrações e seed', async () => {
      const res = await request(app.getHttpServer()).get('/v1/mapa').expect(200);
      const body = res.body as MapaResponse;

      expect(body.atualizado_em).toBeDefined();
      expect(body.linhas.length).toBeGreaterThanOrEqual(2);
      expect(body.estacoes.length).toBeGreaterThan(0);
    });

    it('GET /linhas e GET /linhas/:id retornam dados válidos e 404 padronizado', async () => {
      const resLista = await request(app.getHttpServer())
        .get('/v1/linhas')
        .expect(200);
      const linhas = resLista.body as LinhaResponse[];
      expect(linhas.length).toBeGreaterThanOrEqual(2);

      const resDetalhe = await request(app.getHttpServer())
        .get(`/v1/linhas/${linhas[0].id}`)
        .expect(200);
      expect((resDetalhe.body as LinhaResponse).nome).toBe(linhas[0].nome);

      const resInexistente = await request(app.getHttpServer())
        .get('/v1/linhas/999999')
        .expect(404);
      const erro = resInexistente.body as ErroResponse;
      expect(erro.statusCode).toBe(404);
      expect(erro.path).toBe('/v1/linhas/999999');
    });

    it('GET /estacoes/proximas encontra estações próximas às coordenadas da Estação Recife', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/estacoes/proximas')
        .query({
          lat: estacaoRecife.latitude,
          lng: estacaoRecife.longitude,
        })
        .expect(200);

      const proximas = res.body as EstacaoProximaResponse[];
      expect(proximas.length).toBeGreaterThan(0);
      expect(proximas[0].estacao.id).toBe(estacaoRecife.id);
      expect(proximas[0].na_estacao).toBe(true);
      expect(proximas[0].fora_de_alcance).toBe(false);
    });
  });

  describe('Autenticação (/auth/*) e HttpExceptionFilter', () => {
    it('bloqueia acesso sem Bearer token com 401 padronizado', async () => {
      const res = await request(app.getHttpServer())
        .get('/v1/auth/me')
        .expect(401);

      const erro = res.body as ErroResponse;
      expect(erro.statusCode).toBe(401);
      expect(erro.path).toBe('/v1/auth/me');
      expect(erro.timestamp).toBeDefined();
    });

    it('POST /auth/sync e GET /auth/me provisionam e retornam o perfil do passageiro', async () => {
      const token = criarTokenTeste(
        'e2e-carla-01',
        'carla@metrorec.test',
        'Carla Silva',
      );

      const resSync = await request(app.getHttpServer())
        .post('/v1/auth/sync')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      const perfilSync = resSync.body as PerfilResponse;
      expect(perfilSync.usuario.firebase_uid).toBe('e2e-carla-01');
      expect(perfilSync.usuario.nome).toBe('Carla Silva');
      expect(perfilSync.peso).toBe(1);

      const resMe = await request(app.getHttpServer())
        .get('/v1/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect((resMe.body as PerfilResponse).usuario.id).toBe(
        perfilSync.usuario.id,
      );
    });

    it('POST /auth/custom-token emite token fora de produção e valida DTO', async () => {
      const resOk = await request(app.getHttpServer())
        .post('/v1/auth/custom-token')
        .send({ uid: 'e2e-local-uid' })
        .expect(200);

      expect((resOk.body as { custom_token: string }).custom_token).toBe(
        'custom-e2e-local-uid',
      );

      const resInvalido = await request(app.getHttpServer())
        .post('/v1/auth/custom-token')
        .send({ uid: '', campoExtra: true })
        .expect(400);

      const erro = resInvalido.body as ErroResponse;
      expect(erro.statusCode).toBe(400);
      expect(Array.isArray(erro.message)).toBe(true);
    });
  });

  describe('Fluxo colaborativo de Reportes e Confirmações', () => {
    it('aplica confiança 0 fora do raio na criação, bloqueia duplicata (409), valida raio de 2 km e atinge quórum de confirmação', async () => {
      const tokenAutor = criarTokenTeste('e2e-autor-01');
      const tokenAutorDistante = criarTokenTeste('e2e-autor-distante-02');

      // Regra 3.2.5 — Criação fora do raio (> 2 km) é aceita com confiança inicial 0
      const resDistante = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenAutorDistante}`)
        .send({
          tipo: TipoReporte.ESTACAO,
          estacao_id: estacaoRecife.id,
          status_estacao: StatusEstacao.ATENCAO,
          latitude: Number(estacaoRecife.latitude) + 0.1,
          longitude: Number(estacaoRecife.longitude) + 0.1,
        })
        .expect(201);

      // Coordenadas válidas dentro do raio da estação (confiança inicial = peso 1.0 × 10 = 10)
      const resCriado = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenAutor}`)
        .send({
          tipo: TipoReporte.ESTACAO,
          estacao_id: estacaoRecife.id,
          status_estacao: StatusEstacao.LOTADA,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      const reporteDistante = resDistante.body as { confianca: number };
      const reporte = resCriado.body as {
        id: string;
        tipo: TipoReporte;
        status_estacao: StatusEstacao;
        confianca: number;
      };

      expect(reporteDistante.confianca).toBe(0);
      expect(reporte.id).toBeDefined();
      expect(reporte.tipo).toBe(TipoReporte.ESTACAO);
      expect(reporte.status_estacao).toBe(StatusEstacao.LOTADA);
      expect(reporte.confianca).toBe(10);

      // Regra 3.2.1 — Bloqueio de reporte duplicado pelo mesmo autor em 5 min (409 Conflict)
      const resDuplicado = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenAutor}`)
        .send({
          tipo: TipoReporte.ESTACAO,
          estacao_id: estacaoRecife.id,
          status_estacao: StatusEstacao.LOTADA,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(409);

      expect((resDuplicado.body as ErroResponse).statusCode).toBe(409);

      // Regra 4.1.4 — Bloqueio de confirmação quando o validador está a mais de 2 km
      const tokenValidador1 = criarTokenTeste('e2e-validador-03');
      await request(app.getHttpServer())
        .post(`/v1/reportes/${reporte.id}/confirmacoes`)
        .set('Authorization', `Bearer ${tokenValidador1}`)
        .send({
          tipo: TipoConfirmacao.CONFIRMAR,
          latitude: Number(estacaoRecife.latitude) + 0.1,
          longitude: Number(estacaoRecife.longitude) + 0.1,
        })
        .expect(400);

      // 1ª confirmação válida (wConfirm = 1.0 < 2.0 -> PENDENTE)
      const resConfirm1 = await request(app.getHttpServer())
        .post(`/v1/reportes/${reporte.id}/confirmacoes`)
        .set('Authorization', `Bearer ${tokenValidador1}`)
        .send({
          tipo: TipoConfirmacao.CONFIRMAR,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      expect((resConfirm1.body as { decisao: string }).decisao).toBe('PENDENTE');

      // 2ª confirmação válida atinge quórum (wConfirm = 2.0 >= 2.0 -> CONFIRMADO, confiança = 20)
      const tokenValidador2 = criarTokenTeste('e2e-validador-04');
      const resConfirm2 = await request(app.getHttpServer())
        .post(`/v1/reportes/${reporte.id}/confirmacoes`)
        .set('Authorization', `Bearer ${tokenValidador2}`)
        .send({
          tipo: TipoConfirmacao.CONFIRMAR,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      const confirmacao2 = resConfirm2.body as {
        decisao: string;
        reporte: { confianca: number; reputacao_aplicada: boolean };
      };
      expect(confirmacao2.decisao).toBe('CONFIRMADO');
      expect(confirmacao2.reporte.confianca).toBe(20);
      expect(confirmacao2.reporte.reputacao_aplicada).toBe(true);

      // Status agregado da estação reflete o reporte confirmado (confiança 20 >= limiar 15)
      const resStatus = await request(app.getHttpServer())
        .get(`/v1/estacoes/${estacaoRecife.id}/status`)
        .expect(200);

      expect(resStatus.body).toMatchObject({
        status: StatusEstacao.LOTADA,
        confianca: 20,
      });

      // Autor recebeu +3 de reputação pelo reporte confirmado
      const resPerfilAutor = await request(app.getHttpServer())
        .get('/v1/auth/me')
        .set('Authorization', `Bearer ${tokenAutor}`)
        .expect(200);

      expect((resPerfilAutor.body as PerfilResponse).usuario.reputacao).toBe(3);
    });
  });

  describe('Reportes de Trem (matching e bloqueio em estação fechada)', () => {
    it('exige reputação >= 10 para criar trem inédito (Regra 7.2.2), agrupa reportes no mesmo vagão/sentido (Regra 7.1) e reflete no /mapa (Regra 5.3)', async () => {
      const tokenNovato = criarTokenTeste('e2e-trem-novato-01');
      const tokenVeterano = criarTokenTeste('e2e-trem-veterano-02');
      const tokenPassageiro2 = criarTokenTeste('e2e-trem-passageiro-03');

      // Regra 7.2.2 — Passageiro com reputação 0 não pode registrar trem inédito (403)
      await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenNovato}`)
        .send({
          tipo: TipoReporte.TREM,
          linha_id: estacaoRecife.linha_id,
          sentido: Sentido.CAMARAGIBE,
          estacao_id: estacaoRecife.id,
          id_vagao: 'TUE-101',
          status_trem: StatusTrem.LOTADO,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(403);

      // Provisiona veterano e eleva reputação para 10
      await request(app.getHttpServer())
        .post('/v1/auth/sync')
        .set('Authorization', `Bearer ${tokenVeterano}`)
        .expect(200);
      await dataSource
        .getRepository(Usuario)
        .update({ firebase_uid: 'e2e-trem-veterano-02' }, { reputacao: 10 });

      // 1º reporte no vagão TUE-101 sentido CAMARAGIBE pelo veterano -> cria trem e reporte (201)
      const resTrem1 = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenVeterano}`)
        .send({
          tipo: TipoReporte.TREM,
          linha_id: estacaoRecife.linha_id,
          sentido: Sentido.CAMARAGIBE,
          estacao_id: estacaoRecife.id,
          id_vagao: 'TUE-101',
          status_trem: StatusTrem.LOTADO,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      const reporteTrem1 = resTrem1.body as {
        id: string;
        tipo: TipoReporte;
        trem_id: string | null;
        linha_id: number | null;
        estacao_id: number | null;
        status_trem: StatusTrem | null;
        confianca: number;
      };

      expect(reporteTrem1.tipo).toBe(TipoReporte.TREM);
      expect(reporteTrem1.trem_id).toBeTruthy();
      // Constraint reporte_alvo_unico: reportes de TREM persistem trem_id e mantêm linha_id nulo
      expect(reporteTrem1.linha_id).toBeNull();
      expect(reporteTrem1.estacao_id).toBe(estacaoRecife.id);
      expect(reporteTrem1.status_trem).toBe(StatusTrem.LOTADO);
      expect(reporteTrem1.confianca).toBe(10);

      // 2º reporte no mesmo vagão/linha/sentido por passageiro com reputação 0 -> reutiliza o trem_id existente
      const resTrem2 = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenPassageiro2}`)
        .send({
          tipo: TipoReporte.TREM,
          linha_id: estacaoRecife.linha_id,
          sentido: Sentido.CAMARAGIBE,
          estacao_id: estacaoRecife.id,
          id_vagao: 'TUE-101',
          status_trem: StatusTrem.ATRASO,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      const reporteTrem2 = resTrem2.body as {
        id: string;
        trem_id: string | null;
        status_trem: StatusTrem | null;
      };

      expect(reporteTrem2.id).not.toBe(reporteTrem1.id);
      expect(reporteTrem2.trem_id).toBe(reporteTrem1.trem_id);

      // 3º reporte com vagão distinto (TUE-202) pelo veterano -> cria um segundo trem
      const resTremOutroVagao = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenVeterano}`)
        .send({
          tipo: TipoReporte.TREM,
          linha_id: estacaoRecife.linha_id,
          sentido: Sentido.CAMARAGIBE,
          estacao_id: estacaoRecife.id,
          id_vagao: 'TUE-202',
          status_trem: StatusTrem.NORMAL,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      const reporteTremOutro = resTremOutroVagao.body as {
        trem_id: string | null;
      };
      expect(reporteTremOutro.trem_id).toBeTruthy();
      expect(reporteTremOutro.trem_id).not.toBe(reporteTrem1.trem_id);

      // Regra 5.3 — GET /mapa exibe o trem ativo com o status válido mais recente (ATRASO)
      const resMapa = await request(app.getHttpServer()).get('/v1/mapa').expect(200);
      const mapa = resMapa.body as MapaResponse;
      const tremNoMapa = mapa.trens.find((t) => t.id === reporteTrem1.trem_id);

      expect(tremNoMapa).toBeDefined();
      expect(tremNoMapa?.id_vagao).toBe('TUE-101');
      expect(tremNoMapa?.status_efetivo.status).toBe(StatusTrem.ATRASO);
    });

    it('bloqueia reporte de TREM com 403 quando a estação de avistamento está FECHADA', async () => {
      const tokenAutorFechada = criarTokenTeste('e2e-fechada-autor-01');
      const tokenValidador1 = criarTokenTeste('e2e-fechada-val-01');
      const tokenValidador2 = criarTokenTeste('e2e-fechada-val-02');
      const tokenPassageiroTrem = criarTokenTeste('e2e-trem-bloqueado-01');

      // Reporta estação como FECHADA e atinge quórum de confirmação (confiança 20 >= 15)
      const resEstacaoFechada = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenAutorFechada}`)
        .send({
          tipo: TipoReporte.ESTACAO,
          estacao_id: estacaoRecife.id,
          status_estacao: StatusEstacao.FECHADA,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      const reporteFechada = resEstacaoFechada.body as { id: string };

      for (const token of [tokenValidador1, tokenValidador2]) {
        await request(app.getHttpServer())
          .post(`/v1/reportes/${reporteFechada.id}/confirmacoes`)
          .set('Authorization', `Bearer ${token}`)
          .send({
            tipo: TipoConfirmacao.CONFIRMAR,
            latitude: Number(estacaoRecife.latitude),
            longitude: Number(estacaoRecife.longitude),
          })
          .expect(201);
      }

      // Tentativa de reportar trem na estação fechada deve retornar 403 Forbidden
      const resBloqueado = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenPassageiroTrem}`)
        .send({
          tipo: TipoReporte.TREM,
          linha_id: estacaoRecife.linha_id,
          sentido: Sentido.CAMARAGIBE,
          estacao_id: estacaoRecife.id,
          id_vagao: 'TUE-303',
          status_trem: StatusTrem.NORMAL,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(403);

      const erro = resBloqueado.body as ErroResponse;
      expect(erro.statusCode).toBe(403);
      expect(erro.message).toContain('estação fechada');
    });
  });

  describe('Refutação de reportes e Cooldown pós-refutação', () => {
    it('refuta reporte ao atingir quórum de discordância, penaliza reputações e aplica peso 0.5 no cooldown de 15 min', async () => {
      const tokenAutor = criarTokenTeste('e2e-refutado-autor-01');
      const tokenApoiador = criarTokenTeste('e2e-refutado-apoiador-01');
      const tokensDiscordantes = [
        criarTokenTeste('e2e-refutado-disc-01'),
        criarTokenTeste('e2e-refutado-disc-02'),
        criarTokenTeste('e2e-refutado-disc-03'),
      ];

      // Autor cria reporte de estação PARALISADA dentro do raio (confiança inicial = 10)
      const resReporte = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenAutor}`)
        .send({
          tipo: TipoReporte.ESTACAO,
          estacao_id: estacaoRecife.id,
          status_estacao: StatusEstacao.PARALISADA,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      const reporte = resReporte.body as { id: string; confianca: number };
      expect(reporte.confianca).toBe(10);

      // Um passageiro confirma (wConfirm = 1.0 -> ainda PENDENTE)
      await request(app.getHttpServer())
        .post(`/v1/reportes/${reporte.id}/confirmacoes`)
        .set('Authorization', `Bearer ${tokenApoiador}`)
        .send({
          tipo: TipoConfirmacao.CONFIRMAR,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      // 3 discordâncias atingem wDiscord = 3.0 >= wConfirm (1.0) + limiar (1.5) -> REFUTADO
      await request(app.getHttpServer())
        .post(`/v1/reportes/${reporte.id}/confirmacoes`)
        .set('Authorization', `Bearer ${tokensDiscordantes[0]}`)
        .send({
          tipo: TipoConfirmacao.DISCORDAR,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/v1/reportes/${reporte.id}/confirmacoes`)
        .set('Authorization', `Bearer ${tokensDiscordantes[1]}`)
        .send({
          tipo: TipoConfirmacao.DISCORDAR,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      const resTerceiraDiscordancia = await request(app.getHttpServer())
        .post(`/v1/reportes/${reporte.id}/confirmacoes`)
        .set('Authorization', `Bearer ${tokensDiscordantes[2]}`)
        .send({
          tipo: TipoConfirmacao.DISCORDAR,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      const resultadoRefutacao = resTerceiraDiscordancia.body as {
        decisao: string;
        reporte: { ativo: boolean; reputacao_aplicada: boolean };
      };
      expect(resultadoRefutacao.decisao).toBe('REFUTADO');
      expect(resultadoRefutacao.reporte.ativo).toBe(false);
      expect(resultadoRefutacao.reporte.reputacao_aplicada).toBe(true);

      // Reporte refutado deixa de aparecer na listagem de reportes ativos
      const resAtivos = await request(app.getHttpServer())
        .get('/v1/reportes')
        .query({ alvo: 'estacao', id: estacaoRecife.id })
        .expect(200);

      const ativos = resAtivos.body as Array<{ id: string }>;
      expect(ativos.some((r) => r.id === reporte.id)).toBe(false);

      // Penalidades aplicadas: autor (-5) e apoiador de reporte refutado (-1)
      const resPerfilAutor = await request(app.getHttpServer())
        .get('/v1/auth/me')
        .set('Authorization', `Bearer ${tokenAutor}`)
        .expect(200);
      expect((resPerfilAutor.body as PerfilResponse).usuario.reputacao).toBe(-5);

      const resPerfilApoiador = await request(app.getHttpServer())
        .get('/v1/auth/me')
        .set('Authorization', `Bearer ${tokenApoiador}`)
        .expect(200);
      expect((resPerfilApoiador.body as PerfilResponse).usuario.reputacao).toBe(
        -1,
      );

      // Regra 3.2.3 — Novo reporte do autor dentro de 15 min sofre cooldown (peso 0.5 -> confiança 5)
      const resPosCooldown = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenAutor}`)
        .send({
          tipo: TipoReporte.ESTACAO,
          estacao_id: estacaoRecife.id,
          status_estacao: StatusEstacao.ATENCAO,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      expect((resPosCooldown.body as { confianca: number }).confianca).toBe(5);
    });
  });

  describe('Derivação de status da Linha por Estações (Regras 5.2 e 5.2.1)', () => {
    it('ignora estação com confiança < 20 (Regra 5.2.1) e deriva ATENCAO com 1 estação PARALISADA e PARALISADA com 2 estações PARALISADAS (Regra 5.2)', async () => {
      const linhaId = estacaoRecife.linha_id;
      const tokenAutor1 = criarTokenTeste('e2e-linha-autor-01');
      const tokenValidador1 = criarTokenTeste('e2e-linha-val-01');
      const tokenValidador2 = criarTokenTeste('e2e-linha-val-02');
      const tokenAutor2 = criarTokenTeste('e2e-linha-autor-02');
      const tokenValidador3 = criarTokenTeste('e2e-linha-val-03');
      const tokenValidador4 = criarTokenTeste('e2e-linha-val-04');

      // 1. Reporte inicial PARALISADA na Estação Recife sem quórum (confiança = 10 < 20)
      const resRepRecife = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenAutor1}`)
        .send({
          tipo: TipoReporte.ESTACAO,
          estacao_id: estacaoRecife.id,
          status_estacao: StatusEstacao.PARALISADA,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      const reporteRecife = resRepRecife.body as { id: string };

      // Regra 5.2.1 — Confiança 10 (< 20) não contamina o status da linha
      const resLinhaInicial = await request(app.getHttpServer())
        .get(`/v1/linhas/${linhaId}/status`)
        .expect(200);

      expect(resLinhaInicial.body).toMatchObject({
        status: StatusLinha.NORMAL,
        confianca: 0,
      });

      // 2. Duas confirmações elevam a Estação Recife para confiança = 20 (>= 20)
      for (const token of [tokenValidador1, tokenValidador2]) {
        await request(app.getHttpServer())
          .post(`/v1/reportes/${reporteRecife.id}/confirmacoes`)
          .set('Authorization', `Bearer ${token}`)
          .send({
            tipo: TipoConfirmacao.CONFIRMAR,
            latitude: Number(estacaoRecife.latitude),
            longitude: Number(estacaoRecife.longitude),
          })
          .expect(201);
      }

      // Regra 5.2 — 1 estação PARALISADA com confiança >= 20 deriva status ATENCAO na linha
      const resLinhaAtencao = await request(app.getHttpServer())
        .get(`/v1/linhas/${linhaId}/status`)
        .expect(200);

      expect(resLinhaAtencao.body).toMatchObject({
        status: StatusLinha.ATENCAO,
        confianca: 20,
      });

      // 3. Segunda estação da mesma linha (Joana Bezerra) reportada como PARALISADA e confirmada
      const resRepJoana = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenAutor2}`)
        .send({
          tipo: TipoReporte.ESTACAO,
          estacao_id: estacaoJoanaBezerra.id,
          status_estacao: StatusEstacao.PARALISADA,
          latitude: Number(estacaoJoanaBezerra.latitude),
          longitude: Number(estacaoJoanaBezerra.longitude),
        })
        .expect(201);

      const reporteJoana = resRepJoana.body as { id: string };

      for (const token of [tokenValidador3, tokenValidador4]) {
        await request(app.getHttpServer())
          .post(`/v1/reportes/${reporteJoana.id}/confirmacoes`)
          .set('Authorization', `Bearer ${token}`)
          .send({
            tipo: TipoConfirmacao.CONFIRMAR,
            latitude: Number(estacaoJoanaBezerra.latitude),
            longitude: Number(estacaoJoanaBezerra.longitude),
          })
          .expect(201);
      }

      // Regra 5.2 — 2 estações PARALISADAS com confiança >= 20 derivam status PARALISADA na linha
      const resLinhaParalisada = await request(app.getHttpServer())
        .get(`/v1/linhas/${linhaId}/status`)
        .expect(200);

      expect(resLinhaParalisada.body).toMatchObject({
        status: StatusLinha.PARALISADA,
        confianca: 20,
      });
    });

    it('deriva ATENCAO na linha quando 2 estações distintas atingem ATENCAO com confiança >= 20', async () => {
      const linhaId = estacaoRecife.linha_id;
      const estacoes = [estacaoRecife, estacaoJoanaBezerra];

      for (let i = 0; i < estacoes.length; i++) {
        const estacao = estacoes[i];
        const tokenAutor = criarTokenTeste(`e2e-atencao-autor-${i}`);
        const tokenVal1 = criarTokenTeste(`e2e-atencao-val1-${i}`);
        const tokenVal2 = criarTokenTeste(`e2e-atencao-val2-${i}`);

        const resRep = await request(app.getHttpServer())
          .post('/v1/reportes')
          .set('Authorization', `Bearer ${tokenAutor}`)
          .send({
            tipo: TipoReporte.ESTACAO,
            estacao_id: estacao.id,
            status_estacao: StatusEstacao.ATENCAO,
            latitude: Number(estacao.latitude),
            longitude: Number(estacao.longitude),
          })
          .expect(201);

        const rep = resRep.body as { id: string };

        for (const token of [tokenVal1, tokenVal2]) {
          await request(app.getHttpServer())
            .post(`/v1/reportes/${rep.id}/confirmacoes`)
            .set('Authorization', `Bearer ${token}`)
            .send({
              tipo: TipoConfirmacao.CONFIRMAR,
              latitude: Number(estacao.latitude),
              longitude: Number(estacao.longitude),
            })
            .expect(201);
        }

        const resLinha = await request(app.getHttpServer())
          .get(`/v1/linhas/${linhaId}/status`)
          .expect(200);

        if (i === 0) {
          // Apenas 1 estação em ATENCAO ainda mantém a linha como NORMAL
          expect(resLinha.body).toMatchObject({
            status: StatusLinha.NORMAL,
            confianca: 0,
          });
        } else {
          // 2 estações em ATENCAO derivam ATENCAO na linha
          expect(resLinha.body).toMatchObject({
            status: StatusLinha.ATENCAO,
            confianca: 20,
          });
        }
      }
    });
  });

  describe('Expiração temporal de reportes e recomputação de status', () => {
    it('configura TTL de ~30 min para ESTACAO e LINHA e restaura status NORMAL após expirar', async () => {
      const linhaId = estacaoRecife.linha_id;
      const tokenAutor = criarTokenTeste('e2e-exp-estacao-autor');
      const tokenVal1 = criarTokenTeste('e2e-exp-estacao-val1');
      const tokenVal2 = criarTokenTeste('e2e-exp-estacao-val2');
      const tokenLinhaAutor = criarTokenTeste('e2e-exp-linha-autor');
      const tokenLinhaVal1 = criarTokenTeste('e2e-exp-linha-val1');
      const tokenLinhaVal2 = criarTokenTeste('e2e-exp-linha-val2');

      // 1. Cria e confirma reporte de ESTACAO (TTL esperado ~30 min)
      const resEstacao = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenAutor}`)
        .send({
          tipo: TipoReporte.ESTACAO,
          estacao_id: estacaoRecife.id,
          status_estacao: StatusEstacao.LOTADA,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      const repEstacao = resEstacao.body as {
        id: string;
        data_hora_criacao: string;
        data_hora_expiracao: string;
      };

      const ttlEstacaoMs =
        new Date(repEstacao.data_hora_expiracao).getTime() -
        new Date(repEstacao.data_hora_criacao).getTime();
      expect(ttlEstacaoMs).toBeGreaterThanOrEqual(29 * 60_000);
      expect(ttlEstacaoMs).toBeLessThanOrEqual(31 * 60_000);

      for (const token of [tokenVal1, tokenVal2]) {
        await request(app.getHttpServer())
          .post(`/v1/reportes/${repEstacao.id}/confirmacoes`)
          .set('Authorization', `Bearer ${token}`)
          .send({
            tipo: TipoConfirmacao.CONFIRMAR,
            latitude: Number(estacaoRecife.latitude),
            longitude: Number(estacaoRecife.longitude),
          })
          .expect(201);
      }

      // 2. Cria e confirma reporte explícito de LINHA (TTL esperado ~30 min)
      const resLinha = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenLinhaAutor}`)
        .send({
          tipo: TipoReporte.LINHA,
          linha_id: linhaId,
          status_linha: StatusLinha.PARALISADA,
        })
        .expect(201);

      const repLinha = resLinha.body as {
        id: string;
        data_hora_criacao: string;
        data_hora_expiracao: string;
      };

      const ttlLinhaMs =
        new Date(repLinha.data_hora_expiracao).getTime() -
        new Date(repLinha.data_hora_criacao).getTime();
      expect(ttlLinhaMs).toBeGreaterThanOrEqual(29 * 60_000);
      expect(ttlLinhaMs).toBeLessThanOrEqual(31 * 60_000);

      for (const token of [tokenLinhaVal1, tokenLinhaVal2]) {
        await request(app.getHttpServer())
          .post(`/v1/reportes/${repLinha.id}/confirmacoes`)
          .set('Authorization', `Bearer ${token}`)
          .send({
            tipo: TipoConfirmacao.CONFIRMAR,
          })
          .expect(201);
      }

      // Confirma que ambos os status ativos refletem os reportes antes da expiração
      const resStatusEstacaoAtivo = await request(app.getHttpServer())
        .get(`/v1/estacoes/${estacaoRecife.id}/status`)
        .expect(200);
      expect(resStatusEstacaoAtivo.body).toMatchObject({
        status: StatusEstacao.LOTADA,
        confianca: 20,
      });

      const resStatusLinhaAtivo = await request(app.getHttpServer())
        .get(`/v1/linhas/${linhaId}/status`)
        .expect(200);
      expect(resStatusLinhaAtivo.body).toMatchObject({
        status: StatusLinha.PARALISADA,
        confianca: 20,
      });

      // 3. Simula expiração no banco e limpa cache para recomputar status
      const passado = new Date(Date.now() - 5_000);
      await dataSource
        .getRepository(Reporte)
        .update([repEstacao.id, repLinha.id], { data_hora_expiracao: passado });
      await limparDadosTransacionais(dataSource, app);

      // Recria os reportes já vencidos para validar filtragem por data_hora_expiracao
      await request(app.getHttpServer())
        .post('/v1/auth/sync')
        .set('Authorization', `Bearer ${tokenAutor}`)
        .expect(200);
      const autorDb = await dataSource
        .getRepository(Usuario)
        .findOneByOrFail({ firebase_uid: 'e2e-exp-estacao-autor' });

      await request(app.getHttpServer())
        .post('/v1/auth/sync')
        .set('Authorization', `Bearer ${tokenLinhaAutor}`)
        .expect(200);
      const linhaAutorDb = await dataSource
        .getRepository(Usuario)
        .findOneByOrFail({ firebase_uid: 'e2e-exp-linha-autor' });

      const reporteRepo = dataSource.getRepository(Reporte);
      await reporteRepo.save([
        reporteRepo.create({
          tipo: TipoReporte.ESTACAO,
          usuario_id: autorDb.id,
          estacao_id: estacaoRecife.id,
          linha_id: null,
          trem_id: null,
          status_estacao: StatusEstacao.LOTADA,
          status_linha: null,
          status_trem: null,
          data_hora_criacao: new Date(Date.now() - 31 * 60_000),
          data_hora_expiracao: passado,
          confianca: 20,
          ativo: true,
          reputacao_aplicada: true,
        }),
        reporteRepo.create({
          tipo: TipoReporte.LINHA,
          usuario_id: linhaAutorDb.id,
          estacao_id: null,
          linha_id: linhaId,
          trem_id: null,
          status_estacao: null,
          status_linha: StatusLinha.PARALISADA,
          status_trem: null,
          data_hora_criacao: new Date(Date.now() - 31 * 60_000),
          data_hora_expiracao: passado,
          confianca: 20,
          ativo: true,
          reputacao_aplicada: true,
        }),
      ]);

      const resEstacaoAposExpirar = await request(app.getHttpServer())
        .get(`/v1/estacoes/${estacaoRecife.id}/status`)
        .expect(200);
      expect(resEstacaoAposExpirar.body).toMatchObject({
        status: StatusEstacao.NORMAL,
        confianca: 0,
      });

      const resLinhaAposExpirar = await request(app.getHttpServer())
        .get(`/v1/linhas/${linhaId}/status`)
        .expect(200);
      expect(resLinhaAposExpirar.body).toMatchObject({
        status: StatusLinha.NORMAL,
        confianca: 0,
      });

      const resListagemAtivos = await request(app.getHttpServer())
        .get('/v1/reportes')
        .expect(200);
      expect((resListagemAtivos.body as unknown[]).length).toBe(0);
    });

    it('configura TTL de ~5 min para TREM e remove trem expirado de GET /mapa', async () => {
      const tokenVeterano = criarTokenTeste('e2e-exp-trem-vet');
      await request(app.getHttpServer())
        .post('/v1/auth/sync')
        .set('Authorization', `Bearer ${tokenVeterano}`)
        .expect(200);
      await dataSource
        .getRepository(Usuario)
        .update({ firebase_uid: 'e2e-exp-trem-vet' }, { reputacao: 10 });

      const resTrem = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenVeterano}`)
        .send({
          tipo: TipoReporte.TREM,
          linha_id: estacaoRecife.linha_id,
          sentido: Sentido.CAMARAGIBE,
          estacao_id: estacaoRecife.id,
          id_vagao: 'TUE-EXP-01',
          status_trem: StatusTrem.ATRASO,
          latitude: Number(estacaoRecife.latitude),
          longitude: Number(estacaoRecife.longitude),
        })
        .expect(201);

      const repTrem = resTrem.body as {
        id: string;
        trem_id: string;
        data_hora_criacao: string;
        data_hora_expiracao: string;
      };

      const ttlTremMs =
        new Date(repTrem.data_hora_expiracao).getTime() -
        new Date(repTrem.data_hora_criacao).getTime();
      expect(ttlTremMs).toBeGreaterThanOrEqual(4 * 60_000 + 50_000);
      expect(ttlTremMs).toBeLessThanOrEqual(6 * 60_000);

      // Antes de expirar, trem aparece em GET /mapa
      const resMapaAntes = await request(app.getHttpServer())
        .get('/v1/mapa')
        .expect(200);
      expect(
        (resMapaAntes.body as MapaResponse).trens.some(
          (t) => t.id === repTrem.trem_id,
        ),
      ).toBe(true);

      // Marca o reporte como expirado e limpa o cache
      await dataSource.getRepository(Reporte).update(repTrem.id, {
        data_hora_expiracao: new Date(Date.now() - 1_000),
      });
      await app.get(CacheService).clear();

      const resMapaDepois = await request(app.getHttpServer())
        .get('/v1/mapa')
        .expect(200);
      expect(
        (resMapaDepois.body as MapaResponse).trens.some(
          (t) => t.id === repTrem.trem_id,
        ),
      ).toBe(false);
    });
  });

  describe('Prioridade de reporte explícito de LINHA sobre derivação das estações (Regra 5.2)', () => {
    it('sobrepõe a derivação das estações enquanto o reporte explícito de LINHA está ativo e retorna à derivação após expirar', async () => {
      const linhaId = estacaoRecife.linha_id;
      const estacoesDaLinha = [estacaoRecife, estacaoJoanaBezerra];

      // 1. Cria e confirma 2 estações PARALISADAS para forçar derivação PARALISADA na linha
      for (let i = 0; i < estacoesDaLinha.length; i++) {
        const estacao = estacoesDaLinha[i];
        const tokenAutor = criarTokenTeste(`e2e-prio-est-autor-${i}`);
        const tokenVal1 = criarTokenTeste(`e2e-prio-est-val1-${i}`);
        const tokenVal2 = criarTokenTeste(`e2e-prio-est-val2-${i}`);

        const resRep = await request(app.getHttpServer())
          .post('/v1/reportes')
          .set('Authorization', `Bearer ${tokenAutor}`)
          .send({
            tipo: TipoReporte.ESTACAO,
            estacao_id: estacao.id,
            status_estacao: StatusEstacao.PARALISADA,
            latitude: Number(estacao.latitude),
            longitude: Number(estacao.longitude),
          })
          .expect(201);

        const rep = resRep.body as { id: string };

        for (const token of [tokenVal1, tokenVal2]) {
          await request(app.getHttpServer())
            .post(`/v1/reportes/${rep.id}/confirmacoes`)
            .set('Authorization', `Bearer ${token}`)
            .send({
              tipo: TipoConfirmacao.CONFIRMAR,
              latitude: Number(estacao.latitude),
              longitude: Number(estacao.longitude),
            })
            .expect(201);
        }
      }

      const resDerivadoAntes = await request(app.getHttpServer())
        .get(`/v1/linhas/${linhaId}/status`)
        .expect(200);
      expect(resDerivadoAntes.body).toMatchObject({
        status: StatusLinha.PARALISADA,
        confianca: 20,
      });

      // 2. Cria e confirma reporte explícito de LINHA com status ATENCAO (confiança >= 20)
      const tokenLinhaAutor = criarTokenTeste('e2e-prio-linha-autor');
      const tokenLinhaVal1 = criarTokenTeste('e2e-prio-linha-val1');
      const tokenLinhaVal2 = criarTokenTeste('e2e-prio-linha-val2');

      const resRepLinha = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenLinhaAutor}`)
        .send({
          tipo: TipoReporte.LINHA,
          linha_id: linhaId,
          status_linha: StatusLinha.ATENCAO,
        })
        .expect(201);

      const repLinha = resRepLinha.body as { id: string };

      for (const token of [tokenLinhaVal1, tokenLinhaVal2]) {
        await request(app.getHttpServer())
          .post(`/v1/reportes/${repLinha.id}/confirmacoes`)
          .set('Authorization', `Bearer ${token}`)
          .send({
            tipo: TipoConfirmacao.CONFIRMAR,
          })
          .expect(201);
      }

      // Regra 5.2 — Reporte explícito de LINHA tem prioridade sobre estações PARALISADAS
      const resComPrioridade = await request(app.getHttpServer())
        .get(`/v1/linhas/${linhaId}/status`)
        .expect(200);
      expect(resComPrioridade.body).toMatchObject({
        status: StatusLinha.ATENCAO,
        confianca: 20,
      });

      // 3. Ao expirar o reporte explícito de LINHA, a linha volta à derivação das estações
      await dataSource.getRepository(Reporte).update(repLinha.id, {
        data_hora_expiracao: new Date(Date.now() - 1_000),
      });
      await app.get(CacheService).clear();

      const resAposExpirarLinha = await request(app.getHttpServer())
        .get(`/v1/linhas/${linhaId}/status`)
        .expect(200);
      expect(resAposExpirarLinha.body).toMatchObject({
        status: StatusLinha.PARALISADA,
        confianca: 20,
      });
    });
  });
  describe('Autorização de Rotas e Autoria de Reportes (MVP)', () => {
    const TREM_UUID_INEXISTENTE = '00000000-0000-4000-8000-000000000001';

    it('retorna 404 para POST, PATCH e DELETE em /v1/linhas, /v1/estacoes e /v1/trens mesmo autenticado', async () => {
      const token = criarTokenTeste('uid-e2e-rota-bloqueada');
      const authHeader = { Authorization: `Bearer ${token}` };

      // /v1/linhas — somente leitura
      await request(app.getHttpServer())
        .post('/v1/linhas')
        .set(authHeader)
        .send({ nome: 'Linha Fantasma', cor: '#000000' })
        .expect(404);

      await request(app.getHttpServer())
        .patch('/v1/linhas/1')
        .set(authHeader)
        .send({ nome: 'Linha Alterada' })
        .expect(404);

      await request(app.getHttpServer())
        .delete('/v1/linhas/1')
        .set(authHeader)
        .expect(404);

      // /v1/estacoes — somente leitura
      await request(app.getHttpServer())
        .post('/v1/estacoes')
        .set(authHeader)
        .send({
          nome: 'Estação Fantasma',
          linha_id: 1,
          latitude: -8.0677,
          longitude: -34.8851,
        })
        .expect(404);

      await request(app.getHttpServer())
        .patch('/v1/estacoes/1')
        .set(authHeader)
        .send({ nome: 'Estação Alterada' })
        .expect(404);

      await request(app.getHttpServer())
        .delete('/v1/estacoes/1')
        .set(authHeader)
        .expect(404);

      // /v1/trens — somente leitura (criação ocorre apenas via POST /v1/reportes)
      await request(app.getHttpServer())
        .post('/v1/trens')
        .set(authHeader)
        .send({
          linha_id: 1,
          sentido: Sentido.RECIFE,
          id_vagao: 'TUE-999',
        })
        .expect(404);

      await request(app.getHttpServer())
        .patch(`/v1/trens/${TREM_UUID_INEXISTENTE}`)
        .set(authHeader)
        .send({ id_vagao: 'TUE-000' })
        .expect(404);

      await request(app.getHttpServer())
        .delete(`/v1/trens/${TREM_UUID_INEXISTENTE}`)
        .set(authHeader)
        .expect(404);
    });

    it('bloqueia PATCH e DELETE em /v1/reportes/:id com 403 para outro usuário, rejeita mass assignment e permite ao autor', async () => {
      const tokenAutor = criarTokenTeste('uid-e2e-autor-reporte');
      const tokenTerceiro = criarTokenTeste('uid-e2e-terceiro-reporte');

      // 1. Autor cria um reporte de estação
      const criadoRes = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenAutor}`)
        .send({
          tipo: TipoReporte.ESTACAO,
          estacao_id: 1,
          status_estacao: StatusEstacao.ATENCAO,
        })
        .expect(201);

      const reporteId = (criadoRes.body as { id: string }).id;
      expect(reporteId).toBeDefined();

      // 2. Outro usuário tenta editar -> 403 Forbidden
      await request(app.getHttpServer())
        .patch(`/v1/reportes/${reporteId}`)
        .set('Authorization', `Bearer ${tokenTerceiro}`)
        .send({ status_estacao: StatusEstacao.NORMAL })
        .expect(403);

      // 3. Outro usuário tenta excluir -> 403 Forbidden
      await request(app.getHttpServer())
        .delete(`/v1/reportes/${reporteId}`)
        .set('Authorization', `Bearer ${tokenTerceiro}`)
        .expect(403);

      // 4. Autor tenta enviar campo não permitido (mass assignment) -> 400 Bad Request
      await request(app.getHttpServer())
        .patch(`/v1/reportes/${reporteId}`)
        .set('Authorization', `Bearer ${tokenAutor}`)
        .send({ status_estacao: StatusEstacao.LOTADA, confianca: 100 })
        .expect(400);

      // 5. Autor atualiza legitimamente o status do próprio reporte -> 200 OK
      const atualizadoRes = await request(app.getHttpServer())
        .patch(`/v1/reportes/${reporteId}`)
        .set('Authorization', `Bearer ${tokenAutor}`)
        .send({ status_estacao: StatusEstacao.LOTADA })
        .expect(200);

      expect(
        (atualizadoRes.body as { status_estacao: StatusEstacao }).status_estacao,
      ).toBe(StatusEstacao.LOTADA);

      // 6. Autor exclui o próprio reporte -> 200 OK e GET subsequente retorna 404
      await request(app.getHttpServer())
        .delete(`/v1/reportes/${reporteId}`)
        .set('Authorization', `Bearer ${tokenAutor}`)
        .expect(200);

      await request(app.getHttpServer())
        .get(`/v1/reportes/${reporteId}`)
        .expect(404);
    });
  });
  describe('Via Singela em Linha (trecho De/Para e exibição no /mapa)', () => {
    it('valida trecho obrigatório/distinto, cria reporte VIA_SINGELA e exibe o trecho ativo em GET /v1/mapa', async () => {
      const linhaId = estacaoRecife.linha_id;
      const tokenAutor = criarTokenTeste('e2e-via-singela-autor');
      const tokenVal1 = criarTokenTeste('e2e-via-singela-val1');
      const tokenVal2 = criarTokenTeste('e2e-via-singela-val2');

      // 1. Rejeita VIA_SINGELA sem estacao_de_id / estacao_para_id (400 Bad Request)
      await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenAutor}`)
        .send({
          tipo: TipoReporte.LINHA,
          linha_id: linhaId,
          status_linha: StatusLinha.VIA_SINGELA,
        })
        .expect(400);

      // 2. Rejeita VIA_SINGELA com estacao_de_id === estacao_para_id (400 Bad Request)
      await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenAutor}`)
        .send({
          tipo: TipoReporte.LINHA,
          linha_id: linhaId,
          status_linha: StatusLinha.VIA_SINGELA,
          estacao_de_id: estacaoRecife.id,
          estacao_para_id: estacaoRecife.id,
        })
        .expect(400);

      // 3. Cria reporte válido de VIA_SINGELA entre Recife e Joana Bezerra
      const criadoRes = await request(app.getHttpServer())
        .post('/v1/reportes')
        .set('Authorization', `Bearer ${tokenAutor}`)
        .send({
          tipo: TipoReporte.LINHA,
          linha_id: linhaId,
          status_linha: StatusLinha.VIA_SINGELA,
          estacao_de_id: estacaoRecife.id,
          estacao_para_id: estacaoJoanaBezerra.id,
        })
        .expect(201);

      const reporteCriado = criadoRes.body as {
        id: string;
        status_linha: StatusLinha;
        estacao_de_id: number;
        estacao_para_id: number;
      };
      expect(reporteCriado.status_linha).toBe(StatusLinha.VIA_SINGELA);
      expect(reporteCriado.estacao_de_id).toBe(estacaoRecife.id);
      expect(reporteCriado.estacao_para_id).toBe(estacaoJoanaBezerra.id);

      // 4. Confirma o reporte para atingir confiança >= 20 e atualizar status_efetivo da linha
      for (const token of [tokenVal1, tokenVal2]) {
        await request(app.getHttpServer())
          .post(`/v1/reportes/${reporteCriado.id}/confirmacoes`)
          .set('Authorization', `Bearer ${token}`)
          .send({
            tipo: TipoConfirmacao.CONFIRMAR,
          })
          .expect(201);
      }

      // 5. Verifica que GET /v1/mapa expõe status VIA_SINGELA e o trecho ativo na linha
      const mapaComViaSingelaRes = await request(app.getHttpServer())
        .get('/v1/mapa')
        .expect(200);

      const mapaAtualizadoBody = mapaComViaSingelaRes.body as {
        linhas: Array<{
          id: number;
          status_efetivo: {
            status: StatusLinha;
            confianca: number;
            trecho_via_singela?: {
              estacao_de_id: number;
              estacao_para_id: number;
            } | null;
          };
        }>;
      };

      const linhaAtualizada = mapaAtualizadoBody.linhas.find(
        (l) => l.id === linhaId,
      );
      expect(linhaAtualizada).toBeDefined();
      expect(linhaAtualizada?.status_efetivo.status).toBe(
        StatusLinha.VIA_SINGELA,
      );
      expect(linhaAtualizada?.status_efetivo.trecho_via_singela).toEqual({
        estacao_de_id: estacaoRecife.id,
        estacao_para_id: estacaoJoanaBezerra.id,
      });
    });
  });
});
