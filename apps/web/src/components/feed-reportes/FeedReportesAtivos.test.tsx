import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import {
	StatusEstacao,
	StatusLinha,
	StatusTrem,
	TipoConfirmacao,
	TipoReporte,
	type EstacaoProxima,
	type Reporte,
} from '../../api/types';
import type { LinhaMapa } from '../../api/mapa';
import { useFeedReportesAtivos } from '../../hooks/useFeedReportesAtivos';
import { FeedReportesAtivos } from './FeedReportesAtivos';

const linhasMock: LinhaMapa[] = [
	{
		id: 1,
		nome: 'Linha Centro - Jaboatão',
		cor: '#f97316',
		status_efetivo: StatusLinha.NORMAL,
		sentidos: ['RECIFE', 'JABOATAO'],
		estacoes: [
			{ id: 10, nome: 'Floriano', latitude: -8.11, longitude: -35.01, linha_id: 1, status_efetivo: StatusEstacao.LOTADA },
			{ id: 11, nome: 'Engenho Velho', latitude: -8.10, longitude: -35.00, linha_id: 1, status_efetivo: StatusEstacao.NORMAL },
		],
		trens: [
			{ id: 'trem-26', linha_id: 1, sentido: 'RECIFE', id_vagao: '26', status_efetivo: StatusTrem.SAIU_ESTACAO, estacao_atual_id: 11 },
		],
	},
];

const proximasMock: EstacaoProxima[] = [
	{
		estacao: { id: 10, nome: 'Floriano', latitude: -8.11, longitude: -35.01, linha_id: 1 },
		distancia_metros: 80,
		na_estacao: true,
	},
];

const reportesDuplicadosMock: Reporte[] = [
	{
		id: 'rep-floriano-1',
		tipo: TipoReporte.ESTACAO,
		usuario_id: 'u-joao',
		estacao_id: 10,
		linha_id: 1,
		trem_id: null,
		status_estacao: StatusEstacao.LOTADA,
		status_linha: null,
		status_trem: null,
		data_hora_criacao: '2026-12-02T10:00:00.000Z',
		data_hora_expiracao: '2026-12-02T12:00:00.000Z',
		confianca: 60,
		ativo: true,
	},
	{
		id: 'rep-floriano-2',
		tipo: TipoReporte.ESTACAO,
		usuario_id: 'u-maria',
		estacao_id: 10,
		linha_id: 1,
		trem_id: null,
		status_estacao: StatusEstacao.LOTADA,
		status_linha: null,
		status_trem: null,
		data_hora_criacao: '2026-12-02T10:03:00.000Z',
		data_hora_expiracao: '2026-12-02T12:03:00.000Z',
		confianca: 60,
		ativo: true,
	},
	{
		id: 'rep-floriano-3',
		tipo: TipoReporte.ESTACAO,
		usuario_id: 'u-pedro',
		estacao_id: 10,
		linha_id: 1,
		trem_id: null,
		status_estacao: StatusEstacao.LOTADA,
		status_linha: null,
		status_trem: null,
		data_hora_criacao: '2026-12-02T10:05:00.000Z',
		data_hora_expiracao: '2026-12-02T12:05:00.000Z',
		confianca: 60,
		ativo: true,
	},
];

describe('useFeedReportesAtivos (Agrupamento de reportes idênticos)', () => {
	beforeEach(() => {
		window.localStorage.clear();
	});

	it('agrupa reportes idênticos de múltiplos passageiros em um único item consolidado', () => {
		const { result } = renderHook(() =>
			useFeedReportesAtivos({
				reportes: reportesDuplicadosMock,
				proximas: proximasMock,
				linhas: linhasMock,
			}),
		);

		expect(result.current.totalAtivos).toBe(1);
		expect(result.current.totalProximos).toBe(1);
		expect(result.current.itensFiltrados).toHaveLength(1);

		const grupo = result.current.itensFiltrados[0];
		expect(grupo.quantidadeReportes).toBe(3);
		expect(grupo.reporteIds).toEqual([
			'rep-floriano-3',
			'rep-floriano-2',
			'rep-floriano-1',
		]);
		// Confiança combinada de 3 reportes de 60%: 1 - (0.4^3) = 94%
		expect(grupo.confiancaCombinada).toBe(94);
	});

	it('abre o feed automaticamente após criar um reporte nas primeiras vezes', () => {
		const { result } = renderHook(() =>
			useFeedReportesAtivos({
				reportes: reportesDuplicadosMock,
				proximas: proximasMock,
				linhas: linhasMock,
			}),
		);

		act(() => {
			result.current.notificarReporteCriado('rep-floriano-3');
		});

		expect(result.current.aberto).toBe(true);
		expect(result.current.escopo).toBe('TODOS');
		expect(result.current.reporteRecemCriadoId).toBe('rep-floriano-3');
		expect(result.current.exibindoDicaOnboarding).toBe(true);
	});
});

describe('FeedReportesAtivos (UI agrupada)', () => {
	it('exibe contador de passageiros no grupo e dispara voto para todos os reportes votáveis', () => {
		const onConfirmarGrupo = vi.fn();

		render(
			<FeedReportesAtivos
				open
				anchorEl={document.body}
				escopo="PROXIMOS"
				itens={[
					{
						chaveGrupo: 'ESTACAO:10:LOTADA',
						reportePrincipal: reportesDuplicadosMock[2],
						reporteIds: ['rep-floriano-3', 'rep-floriano-2', 'rep-floriano-1'],
						autorIds: ['u-pedro', 'u-maria', 'u-joao'],
						quantidadeReportes: 3,
						confiancaCombinada: 94,
						tituloAlvo: 'Estação Floriano',
						subtituloAlvo: 'Linha Centro · Jaboatão',
						distanciaTexto: 'Na estação',
						naEstacao: true,
						estacaoId: 10,
						linhaId: 1,
					},
				]}
				totalProximos={1}
				totalTodos={1}
				reporteRecemCriadoId={null}
				exibindoDicaOnboarding={false}
				loading={false}
				error={null}
				usuarioAtualId="u-visitante"
				votandoIds={new Set()}
				agoraMs={Date.parse('2026-12-02T10:15:00.000Z')}
				onChangeEscopo={vi.fn()}
				onClose={vi.fn()}
				onConfirmarGrupo={onConfirmarGrupo}
				onSelecionarAlvo={vi.fn()}
			/>,
		);

		expect(screen.getByText('Estação Floriano')).toBeInTheDocument();
		expect(screen.getByText(/3 passageiros reportaram/i)).toBeInTheDocument();
		expect(screen.getByText(/94% confiança/i)).toBeInTheDocument();

		fireEvent.click(screen.getByRole('button', { name: /confirmar/i }));
		expect(onConfirmarGrupo).toHaveBeenCalledWith(
			['rep-floriano-3', 'rep-floriano-2', 'rep-floriano-1'],
			TipoConfirmacao.CONFIRMAR,
		);
	});

	it('oculta os botões Confirmar e Discordar após o passageiro registrar seu voto', () => {
		const itemGrupo = {
			chaveGrupo: 'ESTACAO:10:LOTADA',
			reportePrincipal: reportesDuplicadosMock[2],
			reporteIds: ['rep-floriano-3', 'rep-floriano-2', 'rep-floriano-1'],
			autorIds: ['u-pedro', 'u-maria', 'u-joao'],
			quantidadeReportes: 3,
			confiancaCombinada: 94,
			tituloAlvo: 'Estação Floriano',
			subtituloAlvo: 'Linha Centro · Jaboatão',
			distanciaTexto: 'Na estação',
			naEstacao: true,
			estacaoId: 10,
			linhaId: 1,
		};

		const { rerender } = render(
			<FeedReportesAtivos
				open
				anchorEl={document.body}
				escopo="PROXIMOS"
				itens={[itemGrupo]}
				totalProximos={1}
				totalTodos={1}
				reporteRecemCriadoId={null}
				exibindoDicaOnboarding={false}
				loading={false}
				error={null}
				usuarioAtualId="u-visitante"
				votandoIds={new Set()}
				votosUsuario={{ 'rep-floriano-3': TipoConfirmacao.CONFIRMAR }}
				agoraMs={Date.parse('2026-12-02T10:15:00.000Z')}
				onChangeEscopo={vi.fn()}
				onClose={vi.fn()}
				onConfirmarGrupo={vi.fn()}
				onSelecionarAlvo={vi.fn()}
			/>,
		);

		expect(screen.queryByRole('button', { name: /confirmar/i })).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: /discordar/i })).not.toBeInTheDocument();
		expect(screen.getByText(/você confirmou este reporte/i)).toBeInTheDocument();

		rerender(
			<FeedReportesAtivos
				open
				anchorEl={document.body}
				escopo="PROXIMOS"
				itens={[itemGrupo]}
				totalProximos={1}
				totalTodos={1}
				reporteRecemCriadoId={null}
				exibindoDicaOnboarding={false}
				loading={false}
				error={null}
				usuarioAtualId="u-visitante"
				votandoIds={new Set()}
				votosUsuario={{ 'rep-floriano-3': TipoConfirmacao.DISCORDAR }}
				agoraMs={Date.parse('2026-12-02T10:15:00.000Z')}
				onChangeEscopo={vi.fn()}
				onClose={vi.fn()}
				onConfirmarGrupo={vi.fn()}
				onSelecionarAlvo={vi.fn()}
			/>,
		);

		expect(screen.getByText(/você discordou deste reporte/i)).toBeInTheDocument();
	});
	it('oculta os botões Confirmar e Discordar após o passageiro registrar seu voto', () => {
		const itemGrupo = {
			chaveGrupo: 'ESTACAO:10:LOTADA',
			reportePrincipal: reportesDuplicadosMock[2],
			reporteIds: ['rep-floriano-3', 'rep-floriano-2', 'rep-floriano-1'],
			autorIds: ['u-pedro', 'u-maria', 'u-joao'],
			quantidadeReportes: 3,
			confiancaCombinada: 94,
			tituloAlvo: 'Estação Floriano',
			subtituloAlvo: 'Linha Centro · Jaboatão',
			distanciaTexto: 'Na estação',
			naEstacao: true,
			estacaoId: 10,
			linhaId: 1,
		};

		const { rerender } = render(
			<FeedReportesAtivos
				open
				anchorEl={document.body}
				escopo="PROXIMOS"
				itens={[itemGrupo]}
				totalProximos={1}
				totalTodos={1}
				reporteRecemCriadoId={null}
				exibindoDicaOnboarding={false}
				loading={false}
				error={null}
				usuarioAtualId="u-visitante"
				votandoIds={new Set()}
				votosUsuario={{ 'rep-floriano-3': TipoConfirmacao.CONFIRMAR }}
				agoraMs={Date.parse('2026-12-02T10:15:00.000Z')}
				onChangeEscopo={vi.fn()}
				onClose={vi.fn()}
				onConfirmarGrupo={vi.fn()}
				onSelecionarAlvo={vi.fn()}
			/>,
		);

		expect(screen.queryByRole('button', { name: /confirmar/i })).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: /discordar/i })).not.toBeInTheDocument();
		expect(screen.getByText(/você confirmou este reporte/i)).toBeInTheDocument();

		rerender(
			<FeedReportesAtivos
				open
				anchorEl={document.body}
				escopo="PROXIMOS"
				itens={[itemGrupo]}
				totalProximos={1}
				totalTodos={1}
				reporteRecemCriadoId={null}
				exibindoDicaOnboarding={false}
				loading={false}
				error={null}
				usuarioAtualId="u-visitante"
				votandoIds={new Set()}
				votosUsuario={{ 'rep-floriano-3': TipoConfirmacao.DISCORDAR }}
				agoraMs={Date.parse('2026-12-02T10:15:00.000Z')}
				onChangeEscopo={vi.fn()}
				onClose={vi.fn()}
				onConfirmarGrupo={vi.fn()}
				onSelecionarAlvo={vi.fn()}
			/>,
		);

		expect(screen.getByText(/você discordou deste reporte/i)).toBeInTheDocument();
	});
});
