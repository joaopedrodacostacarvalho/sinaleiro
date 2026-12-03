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
  sentidos: [],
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
    enviandoReporte: false,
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
    ...overrides,
  };

  return { ...render(<DrawerReporte {...props} />), props };
}

describe('DrawerReporte — layout compacto, gestos e combinação de condições', () => {
  it('exibe faixa compacta de horário e expande detalhes ao clicar no ícone (i)', async () => {
    const user = userEvent.setup();
    renderDrawer();

    const btnDetalhes = screen.getByRole('button', { name: /detalhes do horário/i });
    expect(btnDetalhes).toHaveAttribute('aria-expanded', 'false');

    await user.click(btnDetalhes);
    expect(btnDetalhes).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/substituição de telhados/i)).toBeVisible();
  });

  it('fecha o drawer ao empurrar a barra superior para baixo no mobile', () => {
    const { props } = renderDrawer({ isMobile: true });
    const barra = screen.getByTestId('barra-gesto-reporte');

    fireEvent.pointerDown(barra, { clientY: 120, pointerId: 1 });
    fireEvent.pointerMove(barra, { clientY: 200, pointerId: 1 });
    fireEvent.pointerUp(barra, { clientY: 200, pointerId: 1 });

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it('alterna para Linha ao arrastar para a esquerda e Estação ao arrastar para a direita na aba Trem', () => {
    const onChangeAba = vi.fn();
    renderDrawer({ abaAtiva: 'TREM', onChangeAba });
    const tablist = screen.getByRole('tablist');

    // Arrastar para a esquerda (250 -> 150) avança: Trem -> Linha
    fireEvent.pointerDown(tablist, { clientX: 250, clientY: 200 });
    fireEvent.pointerUp(tablist, { clientX: 150, clientY: 205 });
    expect(onChangeAba).toHaveBeenCalledWith('LINHA');

    // Arrastar para a direita (150 -> 250) volta: Trem -> Estação
    fireEvent.pointerDown(tablist, { clientX: 150, clientY: 200 });
    fireEvent.pointerUp(tablist, { clientX: 250, clientY: 205 });
    expect(onChangeAba).toHaveBeenCalledWith('ESTACAO');
  });

  it('navega para estação anterior e próxima pelas setas no título', async () => {
    const user = userEvent.setup();
    const { props } = renderDrawer({ isMobile: true });

    await user.click(screen.getByRole('button', { name: /próxima estação/i }));
    expect(props.onSelectEstacaoContexto).toHaveBeenCalledWith(linhaSul.estacoes[2], linhaSul);

    await user.click(screen.getByRole('button', { name: /estação anterior/i }));
    expect(props.onSelectEstacaoContexto).toHaveBeenCalledWith(linhaSul.estacoes[0], linhaSul);
  });

  it('permite combinar situação operacional com condições a bordo sem contradições no trem', async () => {
    const user = userEvent.setup();
    const { props } = renderDrawer({ abaAtiva: 'TREM', idVagao: 'TUE-04' });

    // Resumo compacto oculta os 3 selects até clicar em "Alterar"
    expect(screen.queryByLabelText(/estação do avistamento/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /alterar/i })).toBeInTheDocument();

    // Selecionar "Parado na via" substitui "Acabou de sair da estação" (sem contradição)
    await user.click(screen.getByRole('button', { name: /acabou de sair da estação/i }));
    await user.click(screen.getByRole('button', { name: /parado na via/i }));

    // Combina com Lotado + Ar-condicionado quebrado
    await user.click(screen.getByRole('button', { name: /lotado/i }));
    await user.click(screen.getByRole('button', { name: /ar-condicionado quebrado/i }));

    await user.click(screen.getByRole('button', { name: /reportar \(3 condições\)/i }));

    const dialog = screen.getByRole('dialog', { name: /confirmar reporte/i });
    expect(dialog).toHaveTextContent(/Trem TUE-04/i);
    expect(dialog).toHaveTextContent(/Parado na via \+ Lotado \+ Ar-condicionado quebrado/i);

    await user.click(screen.getByRole('button', { name: /confirmar envio/i }));
    expect(props.onEnviarTrem).toHaveBeenCalledWith([
      StatusTrem.PARADO,
      StatusTrem.LOTADO,
      StatusTrem.AR_CONDICIONADO_QUEBRADO,
    ]);
  });

  it('limpa e bloqueia condições a bordo quando Normal ou Avariado é selecionado no trem', async () => {
    const user = userEvent.setup();
    renderDrawer({ abaAtiva: 'TREM' });

    const chipLotado = screen.getByRole('button', { name: /lotado/i });
    await user.click(chipLotado);
    expect(chipLotado).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: /^normal$/i }));
    expect(chipLotado).toHaveAttribute('aria-pressed', 'false');
    expect(chipLotado).toHaveAttribute('aria-disabled', 'true');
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
    expect(dialog).toHaveTextContent(/Via singela · De Recife para Largo da Paz/i);

    await user.click(screen.getByRole('button', { name: /confirmar envio/i }));
    expect(props.onEnviarLinha).toHaveBeenCalledWith(StatusLinha.VIA_SINGELA, {
      estacao_de_id: 10,
      estacao_para_id: 12,
    });
  });

});
