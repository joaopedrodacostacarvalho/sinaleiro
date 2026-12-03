import {
	ForbiddenException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, In, MoreThan, Repository } from 'typeorm';
import { Sentido, TipoReporte } from '@sinaleiro/types/enums';

import { CreateTremDto } from './dto/create-trem.dto.js';
import { UpdateTremDto } from './dto/update-trem.dto.js';
import { Trem } from './entities/trem.entity.js';
import { Reporte } from '../reportes/entities/reporte.entity.js';
import { Usuario } from '../usuarios/entities/usuario.entity.js';

const REPUTACAO_MINIMA_CRIAR_TREM = 10;
const JANELA_TREM_ATIVO_MS = 20 * 60_000;

export interface TremAtivoResumo {
	trem_id: string;
	ultimo_reporte: Date;
	trem: Trem | null;
}

@Injectable()
export class TrensService {
	constructor(
		@InjectRepository(Trem)
		private readonly tremRepo: Repository<Trem>,
		@InjectRepository(Reporte)
		private readonly reporteRepo: Repository<Reporte>,
	) { }

	async resolverTrem(
		linhaId: number,
		sentido: Sentido,
		idVagao: string | null | undefined,
		autor: Pick<Usuario, 'reputacao'>,
	): Promise<Trem> {
		const vagaoNormalizado = idVagao?.trim() || null;

		// Regra 7.1.3 — Match exato por id_vagao tem prioridade
		if (vagaoNormalizado) {
			const porVagao = await this.tremRepo.findOne({
				where: {
					linha_id: linhaId,
					sentido,
					id_vagao: vagaoNormalizado,
				},
			});
			if (porVagao) {
				return porVagao;
			}

			return this.criarTremSeAutorizado(
				linhaId,
				sentido,
				vagaoNormalizado,
				autor,
			);
		}

		// Regra 7.1.1 — Busca candidatos ativos na linha e sentido dentro da janela de 20 min
		const candidatos = await this.tremRepo.find({
			where: { linha_id: linhaId, sentido },
		});

		if (candidatos.length > 0) {
			const ultimosReportes = await this.mapearUltimoReporteAtivo(
				candidatos.map((c) => c.id),
			);
			const ativos = candidatos.filter((c) => ultimosReportes.has(c.id));

			if (ativos.length === 1) {
				return ativos[0];
			}

			if (ativos.length > 1) {
				return ativos.reduce((maisAntigo, atual) => {
					const tempoMaisAntigo = ultimosReportes.get(maisAntigo.id)!.getTime();
					const tempoAtual = ultimosReportes.get(atual.id)!.getTime();
					return tempoAtual < tempoMaisAntigo ? atual : maisAntigo;
				});
			}
		}

		// Nenhum trem ativo encontrado: cria um novo se reputação >= 10 (Regra 7.2.2)
		return this.criarTremSeAutorizado(linhaId, sentido, null, autor);
	}

	async listarAtivos(): Promise<TremAtivoResumo[]> {
		const porTrem = await this.mapearUltimoReporteAtivo();

		if (porTrem.size === 0) {
			return [];
		}

		const trens = await this.tremRepo.find({
			where: { id: In(Array.from(porTrem.keys())) },
		});
		const trensPorId = new Map(trens.map((t) => [t.id, t]));

		return Array.from(porTrem.entries()).map(([trem_id, ultimo_reporte]) => ({
			trem_id,
			ultimo_reporte,
			trem: trensPorId.get(trem_id) ?? null,
		}));
	}

	async create(createTremDto: CreateTremDto): Promise<Trem> {
		const trem = this.tremRepo.create({
			linha_id: createTremDto.linha_id,
			sentido: createTremDto.sentido,
			id_vagao: createTremDto.id_vagao?.trim() || null,
		});
		return this.tremRepo.save(trem);
	}

	async findAll(): Promise<Trem[]> {
		return this.tremRepo.find({ relations: { linha: true } });
	}

	async findOne(id: string): Promise<Trem> {
		const trem = await this.tremRepo.findOne({
			where: { id },
			relations: { linha: true },
		});
		if (!trem) {
			throw new NotFoundException(`Trem #${id} não encontrado`);
		}
		return trem;
	}

	async update(id: string, updateTremDto: UpdateTremDto): Promise<Trem> {
		const trem = await this.findOne(id);
		Object.assign(trem, updateTremDto);
		return this.tremRepo.save(trem);
	}

	async remove(id: string): Promise<void> {
		const trem = await this.findOne(id);
		await this.tremRepo.remove(trem);
	}

	private async mapearUltimoReporteAtivo(
		tremIds?: string[],
	): Promise<Map<string, Date>> {
		if (tremIds && tremIds.length === 0) {
			return new Map();
		}

		const limite = new Date(Date.now() - JANELA_TREM_ATIVO_MS);
		const where: FindOptionsWhere<Reporte> = {
			tipo: TipoReporte.TREM,
			data_hora_criacao: MoreThan(limite),
			...(tremIds ? { trem_id: In(tremIds) } : {}),
		};

		const reportesRecentes = await this.reporteRepo.find({
			where,
			order: { data_hora_criacao: 'DESC' },
		});

		const porTrem = new Map<string, Date>();
		for (const r of reportesRecentes) {
			if (!r.trem_id) continue;
			const criadoEm = new Date(r.data_hora_criacao);
			if (criadoEm.getTime() <= limite.getTime()) continue;

			const atual = porTrem.get(r.trem_id);
			if (!atual || criadoEm.getTime() > atual.getTime()) {
				porTrem.set(r.trem_id, criadoEm);
			}
		}

		return porTrem;
	}

	private async criarTremSeAutorizado(
		linhaId: number,
		sentido: Sentido,
		idVagao: string | null,
		autor: Pick<Usuario, 'reputacao'>,
	): Promise<Trem> {
		if (autor.reputacao < REPUTACAO_MINIMA_CRIAR_TREM) {
			throw new ForbiddenException(
				'Reputação mínima de 10 é necessária para registrar um novo trem',
			);
		}

		const novo = this.tremRepo.create({
			linha_id: linhaId,
			sentido,
			id_vagao: idVagao,
		});
		return this.tremRepo.save(novo);
	}
}
