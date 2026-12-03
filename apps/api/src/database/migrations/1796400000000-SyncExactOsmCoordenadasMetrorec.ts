import type { MigrationInterface, QueryRunner } from 'typeorm';

const COORDENADAS_OSM_METROREC: ReadonlyArray<
  readonly [nome: string, latitude: number, longitude: number]
> = [
    // Tronco Comum Linha Centro
    ['Recife', -8.069174, -34.885366],
    ['Joana Bezerra', -8.07321, -34.895395],
    ['Afogados', -8.077284, -34.906295],
    ['Ipiranga', -8.07774, -34.913338],
    ['Mangueira', -8.079342, -34.921178],
    ['Santa Luzia', -8.084165, -34.930133],
    ['Werneck', -8.085989, -34.936245],
    ['Barro', -8.088879, -34.9458],
    ['Tejipió', -8.090355, -34.956641],
    ['Coqueiral', -8.091437, -34.964716],

    // Ramal Camaragibe (Centro - 1)
    ['Alto do Céu', -8.084802, -34.975005],
    ['Curado', -8.075964, -34.978799],
    ['Rodoviária', -8.064156, -34.980971],
    ['Cosme e Damião', -8.036424, -34.988552],
    ['Camaragibe', -8.024629, -34.995325],

    // Ramal Jaboatão (Centro - 2)
    ['Cavaleiro', -8.093976, -34.972777],
    ['Floriano', -8.106947, -34.99306],
    ['Engenho Velho', -8.108018, -35.005161],
    ['Jaboatão', -8.111132, -35.015257],

    // Linha Sul
    ['Largo da Paz', -8.081525, -34.904899],
    ['Imbiribeira', -8.090205, -34.907513],
    ['Antônio Falcão', -8.109892, -34.909084],
    ['Shopping', -8.116201, -34.910554],
    ['Tancredo Neves', -8.122267, -34.911822],
    ['Aeroporto', -8.134174, -34.914666],
    ['Porta Larga', -8.147063, -34.917615],
    ['Monte dos Guararapes', -8.154462, -34.92019],
    ['Prazeres', -8.161103, -34.92677],
    ['Cajueiro Seco', -8.168399, -34.934078],

    // Linha Diesel (VLT) - Ramal Cabo
    ['Ângelo de Souza', -8.194702, -34.956586],
    ['Pontezinha', -8.221773, -34.965369],
    ['Ponte dos Carvalhos', -8.245448, -34.977249],
    ['Santo Inácio', -8.279834, -35.023922],
    ['Cabo', -8.286381, -35.036463],

    // Linha Diesel (VLT) - Ramal Curado
    ['Marcos Freire', -8.138368, -34.968058],
    ['Jorge Lins', -8.106143, -34.98341],
  ];

export class SyncExactOsmCoordenadasMetrorec1796400000000
  implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const [{ tabela }] = (await queryRunner.query(
      `SELECT to_regclass('public.estacao') AS tabela`,
    )) as Array<{ tabela: string | null }>;

    if (!tabela) {
      return;
    }

    await queryRunner.query(
      `UPDATE estacao SET nome = 'Werneck' WHERE nome = 'Edgar Werneck'`,
    );

    for (const [nome, latitude, longitude] of COORDENADAS_OSM_METROREC) {
      await queryRunner.query(
        `UPDATE estacao SET latitude = $1, longitude = $2 WHERE nome = $3`,
        [latitude, longitude, nome],
      );
    }
  }

  public async down(): Promise<void> {
    // Coordenadas anteriores eram aproximadas; rollback não aplicável.
  }
}
