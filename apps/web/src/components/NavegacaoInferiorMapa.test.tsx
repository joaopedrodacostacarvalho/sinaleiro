import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NavegacaoInferiorMapa } from './NavegacaoInferiorMapa';

describe('NavegacaoInferiorMapa — responsividade mobile e desktop', () => {
  const baseProps = {
    isMobile: true,
    drawerAberto: false,
    feedAberto: false,
    escopoFeed: 'PROXIMOS' as const,
    itensFeed: [],
    totalProximos: 0,
    totalReportesAtivos: 4,
    reporteRecemCriadoId: null,
    exibindoDicaOnboarding: false,
    loadingReportes: false,
    erroReportes: null,
    votandoIds: new Set<string>(),
    agoraMs: Date.parse('2026-12-02T10:00:00.000Z'),
    onChangeEscopoFeed: vi.fn(),
    onAbrirReportes: vi.fn(),
    onFecharReportes: vi.fn(),
    onConfirmarGrupo: vi.fn(),
    onSelecionarAlvoFeed: vi.fn(),
    onAbrirReporte: vi.fn(),
    onCentralizarGPS: vi.fn(),
  };

  it('exibe Reportes, Novo reporte e Horários na barra inferior mobile e Minha localização acima dela', () => {
    render(<NavegacaoInferiorMapa {...baseProps} />);

    expect(screen.getByRole('button', { name: /reportes/i })).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /novo reporte/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /horários/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /minha localização/i })).toBeInTheDocument();
  });

  it('dispara ações da barra inferior e abre popover de horários no mobile', () => {
    render(<NavegacaoInferiorMapa {...baseProps} />);

    fireEvent.click(screen.getByRole('button', { name: /reportes/i }));
    expect(baseProps.onAbrirReportes).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /novo reporte/i }));
    expect(baseProps.onAbrirReporte).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /minha localização/i }));
    expect(baseProps.onCentralizarGPS).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /horários/i }));
    expect(screen.getByText(/grade horária/i)).toBeInTheDocument();
  });

  it('renderiza FABs flutuantes no desktop sem barra de navegação inferior', () => {
    render(<NavegacaoInferiorMapa {...baseProps} isMobile={false} />);

    expect(screen.getByRole('button', { name: /novo reporte/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /minha localização/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /horários/i })).not.toBeInTheDocument();
  });
});
