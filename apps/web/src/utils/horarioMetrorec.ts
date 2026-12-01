export interface StatusOperacaoLinha {
  aberta: boolean;
  resumoHorario: string;
  avisoEspecial?: string;
}

const DOMINGOS_ABERTOS_DEZ_2026 = new Set([6, 13, 20, 27]);

export function verificarHorarioLinha(
  nomeLinha: string,
  agora: Date = new Date(),
): StatusOperacaoLinha {
  // Converte para o fuso de Recife (UTC-3)
  const recifeStr = agora.toLocaleString('en-US', { timeZone: 'America/Recife' });
  const dataRecife = new Date(recifeStr);

  const diaSemana = dataRecife.getDay(); // 0 = Dom, 1 = Seg ... 6 = Sáb
  const diaMes = dataRecife.getDate();
  const mes = dataRecife.getMonth(); // 11 = Dezembro
  const ano = dataRecife.getFullYear();
  const horaDecimal = dataRecife.getHours() + dataRecife.getMinutes() / 60;

  const lower = nomeLinha.toLowerCase();
  const ehDieselVlt =
    lower.includes('vlt') ||
    lower.includes('diesel') ||
    lower.includes('curado') ||
    lower.includes('cabo');

  if (ehDieselVlt) {
    if (diaSemana === 0) {
      return {
        aberta: false,
        resumoHorario: 'VLT / Diesel: Seg–Sex 5h–20h · Sáb 5h–15h (não opera aos domingos)',
      };
    }
    if (diaSemana === 6) {
      return {
        aberta: horaDecimal >= 5 && horaDecimal < 15,
        resumoHorario: 'VLT / Diesel: Sábados das 5h às 15h',
      };
    }
    return {
      aberta: horaDecimal >= 5 && horaDecimal < 20,
      resumoHorario: 'VLT / Diesel: Segunda a sexta das 5h às 20h',
    };
  }

  // Linhas Centro (Camaragibe / Jaboatão) e Sul
  const ehDomingoEspecialDez2026 =
    ano === 2026 && mes === 11 && diaSemana === 0 && DOMINGOS_ABERTOS_DEZ_2026.has(diaMes);

  const diaOperacional = diaSemana >= 1 && diaSemana <= 6 || ehDomingoEspecialDez2026;
  const aberta = diaOperacional && horaDecimal >= 5 && horaDecimal < 22;

  return {
    aberta,
    resumoHorario:
      'Linhas Centro e Sul: 5h às 22h (seg–sáb e domingos 6, 13, 20 e 27/dez)',
    avisoEspecial:
      'Fechamento às 22h devido às obras de substituição de telhados (Afogados e Joana Bezerra).',
  };
}
