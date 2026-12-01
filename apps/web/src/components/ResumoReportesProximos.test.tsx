import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { StatusEstacao, TipoConfirmacao, TipoReporte, type EstacaoProxima, type Reporte } from '../api/types';
import { ResumoReportesProximos } from './ResumoReportesProximos';

const proximasMock: EstacaoProxima[] = [
  {
    estacao: { id: 10, nome: 'Jaboatão', latitude: -8.11, longitude: -35.01, linha_id: 1 },
    distancia_metros: 120,
    na_estacao: true,
  },
  {
    estacao: { id: 11, nome: 'Engenho Velho', latitude: -8.10, longitude: -35.00, linha_id: 1 },
    distancia_metros: 850,
  },
];

const reportesMock: Reporte[] = [
  {
    id: 'rep-1',
    tipo: TipoReporte.ESTACAO,
    usuario_id: 'u-2',
    estacao_id: 10,
    linha_id: 1,
    trem_id: null,
    status_estacao: StatusEstacao.LOTADA,
    status_linha: null,
    status_trem: null,
    data_hora_criacao: '2026-12-01T10:00:00.000Z',
    data_hora_expiracao: '2026-12-01T12:00:00.000Z',
    confianca: 0.85,
    ativo: true,
  },
];

describe('ResumoReportesProximos', () => {
  it('exibe estado de carregamento acessível', () => {
    render(
      <ResumoReportesProximos
        open
        anchorEl={document.body}
        proximas={proximasMock}
        reportes={[]}
        loading
        error={null}
        votandoId={null}
        agoraMs={Date.parse('2026-12-01T10:30:00.000Z')}
        onClose={vi.fn()}
        onConfirmar={vi.fn()}
        onSelecionarEstacao={vi.fn()}
      />,
    );

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('exibe estado vazio quando não há reportes nas estações próximas', () => {
    render(
      <ResumoReportesProximos
        open
        anchorEl={document.body}
        proximas={proximasMock}
        reportes={[]}
        loading={false}
        error={null}
        votandoId={null}
        agoraMs={Date.parse('2026-12-01T10:30:00.000Z')}
        onClose={vi.fn()}
        onConfirmar={vi.fn()}
        onSelecionarEstacao={vi.fn()}
      />,
    );

    expect(screen.getByText(/nenhum reporte ativo nas estações próximas/i)).toBeInTheDocument();
  });

  it('exibe estado de erro com alerta', () => {
    render(
      <ResumoReportesProximos
        open
        anchorEl={document.body}
        proximas={proximasMock}
        reportes={[]}
        loading={false}
        error="Falha ao carregar reportes"
        votandoId={null}
        agoraMs={Date.parse('2026-12-01T10:30:00.000Z')}
        onClose={vi.fn()}
        onConfirmar={vi.fn()}
        onSelecionarEstacao={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/falha ao carregar reportes/i);
  });

  it('lista reportes agrupados por estação próxima e permite confirmar', () => {
    const onConfirmar = vi.fn();
    render(
      <ResumoReportesProximos
        open
        anchorEl={document.body}
        proximas={proximasMock}
        reportes={reportesMock}
        loading={false}
        error={null}
        votandoId={null}
        agoraMs={Date.parse('2026-12-01T10:30:00.000Z')}
        onClose={vi.fn()}
        onConfirmar={onConfirmar}
        onSelecionarEstacao={vi.fn()}
      />,
    );

    expect(screen.getByText('Jaboatão')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /confirmar/i }));
    expect(onConfirmar).toHaveBeenCalledWith('rep-1', TipoConfirmacao.CONFIRMAR);
  });
});
