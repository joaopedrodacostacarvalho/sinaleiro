import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { TrensService } from './trens.service.js';
import { Sentido } from '@sinaleiro/types/enums';
import { makeReporte, makeUsuario } from '../../test/fixtures.js';

describe('TrensService.resolverTrem() — Regra 7.1', () => {
	let service: TrensService;
	let tremRepo: any;
	let reporteRepo: any;

	beforeEach(() => {
		tremRepo = {
			find: vi.fn().mockResolvedValue([]),
			findOne: vi.fn().mockResolvedValue(null),
			create: vi.fn((d) => ({ id: 'novo-trem', ...d })),
			save: vi.fn(async (e) => e),
		};
		reporteRepo = {
			findOne: vi.fn().mockResolvedValue(null),
			find: vi.fn().mockResolvedValue([]),
		};
		service = new TrensService(tremRepo, reporteRepo);
	});

	it('usa id_vagao quando preenchido (match exato)', async () => {
		const trem = { id: 't-1', id_vagao: 'TUE 101', linha_id: 1, sentido: Sentido.RECIFE };
		tremRepo.findOne.mockResolvedValue(trem);
		const r = await service.resolverTrem(1, Sentido.RECIFE, 'TUE 101', makeUsuario({ reputacao: 0 }));
		expect(r.id).toBe('t-1');
	});

	it('retorna único candidato ativo se só há 1 dentro da janela de 20 min', async () => {
		tremRepo.find.mockResolvedValue([
			{ id: 't-1', linha_id: 1, sentido: Sentido.RECIFE },
		]);
		reporteRepo.find.mockResolvedValue([
			makeReporte({ trem_id: 't-1', data_hora_criacao: new Date(Date.now() - 5 * 60_000) }),
		]);

		const r = await service.resolverTrem(1, Sentido.RECIFE, null, makeUsuario({ reputacao: 50 }));
		expect(r.id).toBe('t-1');
	});

	it('escolhe o trem ativo com último reporte mais antigo (round-robin) em query única', async () => {
		tremRepo.find.mockResolvedValue([
			{ id: 't-1', linha_id: 1, sentido: Sentido.RECIFE },
			{ id: 't-2', linha_id: 1, sentido: Sentido.RECIFE },
		]);
		reporteRepo.find.mockResolvedValue([
			makeReporte({ trem_id: 't-1', data_hora_criacao: new Date(Date.now() - 2 * 60_000) }),
			makeReporte({ trem_id: 't-2', data_hora_criacao: new Date(Date.now() - 12 * 60_000) }),
		]);

		const r = await service.resolverTrem(1, Sentido.RECIFE, null, makeUsuario({ reputacao: 50 }));

		expect(r.id).toBe('t-2');
		expect(reporteRepo.find).toHaveBeenCalledTimes(1);
	});

	it('ignora trens expirados (> 20 min) e cria novo trem se autor tem reputação ≥ 10', async () => {
		tremRepo.find.mockResolvedValue([
			{ id: 't-expirado', linha_id: 1, sentido: Sentido.RECIFE },
		]);
		reporteRepo.find.mockResolvedValue([
			makeReporte({ trem_id: 't-expirado', data_hora_criacao: new Date(Date.now() - 25 * 60_000) }),
		]);

		const r = await service.resolverTrem(1, Sentido.RECIFE, null, makeUsuario({ reputacao: 10 }));

		expect(r.id).toBe('novo-trem');
		expect(tremRepo.save).toHaveBeenCalledTimes(1);
	});

	it('lança 403 se só existem trens expirados (> 20 min) e reputação < 10', async () => {
		tremRepo.find.mockResolvedValue([
			{ id: 't-expirado', linha_id: 1, sentido: Sentido.RECIFE },
		]);
		reporteRepo.find.mockResolvedValue([
			makeReporte({ trem_id: 't-expirado', data_hora_criacao: new Date(Date.now() - 30 * 60_000) }),
		]);

		await expect(
			service.resolverTrem(1, Sentido.RECIFE, null, makeUsuario({ reputacao: 5 })),
		).rejects.toThrow(ForbiddenException);
	});

	it('cria trem novo se nenhum candidato e autor tem reputação ≥ 10 (Regra 7.2.2)', async () => {
		tremRepo.find.mockResolvedValue([]);
		const r = await service.resolverTrem(1, Sentido.RECIFE, null, makeUsuario({ reputacao: 10 }));
		expect(r.id).toBe('novo-trem');
		expect(tremRepo.save).toHaveBeenCalled();
	});

	it('403 se precisa criar trem e reputação < 10 (Regra 7.2.2)', async () => {
		tremRepo.find.mockResolvedValue([]);
		await expect(service.resolverTrem(1, Sentido.RECIFE, null, makeUsuario({ reputacao: 5 })))
			.rejects.toThrow(ForbiddenException);
	});
});
