import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { LinhaMapa } from '../api/mapa';
import { StatusEstacao, StatusLinha, StatusTrem } from '../api/types';
import { DrawerReporte } from './DrawerReporte';

const linhaSul: LinhaMapa = {
  id: 2,
  nome: 'Linha Sul',
  cor: '#2563EB',
  status_efetivo: StatusLinha.NORMAL,
  confianca_efetiva: 90,
  estacoes: [
    {
      id: 10,
      nome: 'Recife',
      linha_id: 2,
      ordem: 1,
      latitude: -8.067,
      longitude: -34.885,
      status_efetivo: StatusEstacao.NORMAL,
      confianca_efetiva: 90,
    },
    {
      id: 11,
      nome: 'Joana Bezerra',
      linha_id: 2,
      ordem: 2,
      latitude: -8.074,
      longitude: -34.895,
      status_efetivo: StatusEstacao.NORMAL,
      confianca_efetiva: 90,
    },
    {
      id: 12,
      nome: 'Largo da Paz',
      linha_id: 2,
      ordem: 3,
      latitude: -8.083,
      longitude: -34.904,
      status_efetivo: StatusEstacao.NORMAL,
      confianca_efetiva: 90,
    },
  ],
  trens: [],
  sentidos: []
};
const todasEstacoes = linhaSul.estacoes.map((estacao) => ({
  estacao,
  linha: linhaSul,
}));

function renderDrawer(
  overrides: Partial<React.ComponentProps<typeof DrawerReporte>> = {},
) {
  const props: React.ComponentProps<typeof DrawerReporte> = {
    open: true,
    isMobile: false,
    abaAtiva: 'ESTACAO',
    linhas: [linhaSul],
    todasEstacoes,
    estacaoAtual: linhaSul.estacoes[1],
    proximas: [],
    linhaAtual: linhaSul,
    tremAlvo: null,
    sentidosDisponiveis: ['Cajueiro Seco', 'Recife'],
    sentidoTremEfetivo: 'Cajueiro Seco',
    idVagao: '',
    reputacaoAtual: 15,
    usuarioAtualId: 'user-1',
    reportesAtivos: [],
    loadingReportes: false,
    enviandoReporte: false,
    votandoId: null,
    agoraMs: new Date('2026-12-01T10:00:00-03:00').getTime(),
    onClose: vi.fn(),
    onChangeAba: vi.fn(),
    onSelectEstacaoContexto: vi.fn(),
    onChangeLinhaId: vi.fn(),
    onChangeSentidoTrem: vi.fn(),
    onChangeIdVagao: vi.fn(),
    onEnviarEstacao: vi.fn(),
    onEnviarTrem: vi.fn(),
    onEnviarLinha: vi.fn(),
    onConfirmarReporte: vi.fn(),
    ...overrides,
  };

  return { ...render(<DrawerReporte {...props} />), props };
}

describe('DrawerReporte — gestos, setas e confirmação', () => {
  it('minimiza ao arrastar a barra superior para baixo no mobile e restaura ao expandir', async () => {
    const user = userEvent.setup();
    renderDrawer({ isMobile: true });
    const handle = screen.getByTestId('barra-gesto-reporte');

    expect(screen.getByRole('tab', { name: /estação/i })).toBeInTheDocument();

    fireEvent.pointerDown(handle, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientY: 180, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientY: 180, pointerId: 1 });

    expect(screen.queryByRole('tab', { name: /estação/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /expandir janela de reporte/i }));
    expect(screen.getByRole('tab', { name: /estação/i })).toBeInTheDocument();
  });

  it('navega para estação anterior e próxima pelas setas no título sem exibir seletor redundante', async () => {
    const user = userEvent.setup();
    const { props } = renderDrawer({ isMobile: true });

    expect(screen.queryByRole('combobox', { name: /estação/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /próxima estação/i }));
    expect(props.onSelectEstacaoContexto).toHaveBeenCalledWith(linhaSul.estacoes[2], linhaSul);

    await user.click(screen.getByRole('button', { name: /estação anterior/i }));
    expect(props.onSelectEstacaoContexto).toHaveBeenCalledWith(linhaSul.estacoes[0], linhaSul);
  });

  it('exige confirmação antes de enviar reporte de estação', async () => {
    const user = userEvent.setup();
    const { props } = renderDrawer();

    await user.click(screen.getByRole('button', { name: /lotada/i }));
    expect(screen.getByRole('dialog', { name: /confirmar reporte/i })).toBeInTheDocument();
    expect(props.onEnviarEstacao).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /confirmar envio/i }));
    expect(props.onEnviarEstacao).toHaveBeenCalledWith(StatusEstacao.LOTADA);
  });

  it('exige confirmação antes de enviar reporte de trem com prefixo, sentido e estação', async () => {
    const user = userEvent.setup();
    const { props } = renderDrawer({ abaAtiva: 'TREM', idVagao: 'TUE-04' });

    await user.click(screen.getByRole('button', { name: /lotado/i }));
    const dialog = screen.getByRole('dialog', { name: /confirmar reporte/i });
    expect(dialog).toHaveTextContent(/Trem TUE-04/i);
    expect(dialog).toHaveTextContent(/Joana Bezerra/i);
    expect(props.onEnviarTrem).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /confirmar envio/i }));
    expect(props.onEnviarTrem).toHaveBeenCalledWith(StatusTrem.LOTADO);
  });

  it('exige confirmação antes de enviar reporte de linha', async () => {
    const user = userEvent.setup();
    const { props } = renderDrawer({ abaAtiva: 'LINHA' });

    await user.click(screen.getByRole('button', { name: /paralisada/i }));
    const dialog = screen.getByRole('dialog', { name: /confirmar reporte/i });
    expect(dialog).toHaveTextContent(/Linha Sul/i);
    expect(props.onEnviarLinha).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /confirmar envio/i }));
    expect(props.onEnviarLinha).toHaveBeenCalledWith(StatusLinha.PARALISADA);
  });
  it('exige seleção de trecho De/Para e confirmação antes de enviar reporte de Via singela', async () => {
    const user = userEvent.setup();
    const { props } = renderDrawer({ abaAtiva: 'LINHA' });

    await user.click(screen.getByRole('button', { name: /via singela/i }));

    const btnConfirmarTrecho = screen.getByRole('button', {
      name: /continuar com via singela/i,
    });
    expect(btnConfirmarTrecho).toBeDisabled();

    await user.click(screen.getByLabelText(/de \(estação inicial\)/i));
    await user.click(screen.getByRole('option', { name: 'Recife' }));

    await user.click(screen.getByLabelText(/para \(estação final\)/i));
    await user.click(screen.getByRole('option', { name: 'Largo da Paz' }));

    expect(btnConfirmarTrecho).toBeEnabled();
    await user.click(btnConfirmarTrecho);

    const dialog = screen.getByRole('dialog', { name: /confirmar reporte/i });
    expect(dialog).toHaveTextContent(/Linha Sul/i);
    expect(dialog).toHaveTextContent(/Via singela · De Recife para Largo da Paz/i);
    expect(props.onEnviarLinha).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /confirmar envio/i }));
    expect(props.onEnviarLinha).toHaveBeenCalledWith(StatusLinha.VIA_SINGELA, {
      estacao_de_id: 10,
      estacao_para_id: 12,
    });
  });
});
