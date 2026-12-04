import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BannerStatusPwa } from './BannerStatusPwa';

describe('BannerStatusPwa', () => {
  it('não renderiza alerta quando está online e sem atualização pendente', () => {
    const { container } = render(
      <BannerStatusPwa
        online={true}
        usandoCacheOffline={false}
        ultimaSincronizacaoEm="2026-12-03T20:10:00.000Z"
        atualizacaoDisponivel={false}
        onAtualizar={vi.fn()}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('exibe indicador de modo offline com horário da última sincronização', () => {
    render(
      <BannerStatusPwa
        online={false}
        usandoCacheOffline={true}
        ultimaSincronizacaoEm="2026-12-03T20:10:00.000Z"
        atualizacaoDisponivel={false}
        onAtualizar={vi.fn()}
      />,
    );

    expect(screen.getByText(/sem conexão com a internet/i)).toBeInTheDocument();
    expect(screen.getByText(/última sincronização às \d{2}:\d{2}/i)).toBeInTheDocument();
  });

  it('exibe aviso de nova versão disponível e aciona callback ao clicar em Atualizar', () => {
    const onAtualizar = vi.fn();

    render(
      <BannerStatusPwa
        online={true}
        usandoCacheOffline={false}
        ultimaSincronizacaoEm={null}
        atualizacaoDisponivel={true}
        onAtualizar={onAtualizar}
      />,
    );

    expect(screen.getByText(/nova versão do sinaleiro disponível/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /atualizar/i }));
    expect(onAtualizar).toHaveBeenCalledTimes(1);
  });
});
