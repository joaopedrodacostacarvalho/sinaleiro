import {
	Alert,
	Box,
	Button,
	Chip,
	CircularProgress,
	Divider,
	IconButton,
	Paper,
	Popover,
	Stack,
	ToggleButton,
	ToggleButtonGroup,
	Typography,
} from '@mui/material';
import {
	Campaign,
	CheckCircleOutlined,
	Close,
	Group,
	ThumbDownAltOutlined,
	ThumbUpAltOutlined,
} from '@mui/icons-material';
import {
	TipoConfirmacao,
	TipoReporte,
	type Reporte,
} from '../../api/types';
import {
	getVisualEstacao,
	getVisualLinha,
	getVisualTrem,
} from '../../constants/statusVisual';
import type { EscopoFeedReportes } from '../../constants/reportesFeed';
import type { ItemFeedReporte } from '../../hooks/useFeedReportesAtivos';
import { formatarTempoRestante } from '../../utils/metrorecFormatters';
import { StatusIcon } from '../StatusIcon';
import {
	feedScrollListSx,
	getCardReporteSx,
	popoverPaperSx,
} from './FeedReportesAtivos.styles';

export interface FeedReportesAtivosProps {
	open: boolean;
	anchorEl: HTMLElement | null;
	escopo: EscopoFeedReportes;
	itens: ItemFeedReporte[];
	totalProximos: number;
	totalTodos: number;
	reporteRecemCriadoId: string | null;
	exibindoDicaOnboarding: boolean;
	loading: boolean;
	error: string | null;
	usuarioAtualId?: string;
	votandoIds: Set<string>;
	votosUsuario?: Record<string, TipoConfirmacao>;
	agoraMs: number;
	anchorOrigin?: { vertical: 'top' | 'bottom'; horizontal: 'left' | 'center' | 'right' };
	transformOrigin?: { vertical: 'top' | 'bottom'; horizontal: 'left' | 'center' | 'right' };
	onChangeEscopo: (novoEscopo: EscopoFeedReportes) => void;
	onClose: () => void;
	onConfirmarGrupo: (reporteIds: string[], tipo: TipoConfirmacao) => void;
	onSelecionarAlvo: (item: ItemFeedReporte) => void;
}

function resolverVisualReporte(reporte: Reporte) {
	if (reporte.tipo === TipoReporte.ESTACAO) {
		return getVisualEstacao(reporte.status_estacao);
	}
	if (reporte.tipo === TipoReporte.TREM) {
		return getVisualTrem(reporte.status_trem);
	}
	return getVisualLinha(reporte.status_linha);
}

export function FeedReportesAtivos({
	open,
	anchorEl,
	escopo,
	itens,
	totalProximos,
	totalTodos,
	reporteRecemCriadoId,
	exibindoDicaOnboarding,
	loading,
	error,
	usuarioAtualId,
	votandoIds,
	votosUsuario,
	agoraMs,
	anchorOrigin = { vertical: 'bottom', horizontal: 'right' },
	transformOrigin = { vertical: 'top', horizontal: 'right' },
	onChangeEscopo,
	onClose,
	onConfirmarGrupo,
	onSelecionarAlvo,
}: FeedReportesAtivosProps) {
	return (
		<Popover
			open={open}
			anchorEl={anchorEl}
			onClose={onClose}
			anchorOrigin={anchorOrigin}
			transformOrigin={transformOrigin}
			slotProps={{ paper: { sx: popoverPaperSx } }}
		>
			<Stack spacing={1.5}>
				<Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
					<Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
						<Campaign fontSize="small" color="primary" />
						<Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
							Reportes ativos
						</Typography>
					</Stack>
					<IconButton
						size="small"
						aria-label="Fechar painel de reportes ativos"
						onClick={onClose}
					>
						<Close fontSize="small" />
					</IconButton>
				</Stack>

				<ToggleButtonGroup
					exclusive
					fullWidth
					size="small"
					value={escopo}
					aria-label="Filtro de alcance dos reportes"
					onChange={(_, valor: EscopoFeedReportes | null) => {
						if (valor) onChangeEscopo(valor);
					}}
				>
					<ToggleButton value="PROXIMOS">
						Perto de você ({totalProximos})
					</ToggleButton>
					<ToggleButton value="TODOS">
						Todos ({totalTodos})
					</ToggleButton>
				</ToggleButtonGroup>

				{exibindoDicaOnboarding && (
					<Alert severity="info" sx={{ py: 0.5 }}>
						Toque em <strong>Reportes</strong> no topo sempre que quiser conferir ou validar alertas da rede.
					</Alert>
				)}

				<Divider />

				{loading && (
					<Box sx={{ py: 3, display: 'flex', justifyContent: 'center' }}>
						<CircularProgress size={28} aria-label="Carregando reportes ativos" />
					</Box>
				)}

				{!loading && error && (
					<Alert severity="error" role="alert">
						{error}
					</Alert>
				)}

				{!loading && !error && itens.length === 0 && (
					<Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
						<Typography variant="body2" color="text.secondary">
							{escopo === 'PROXIMOS'
								? 'Nenhum reporte ativo nas estações próximas no momento.'
								: 'Nenhum reporte ativo no sistema no momento.'}
						</Typography>
					</Paper>
				)}

				{!loading && !error && itens.length > 0 && (
					<Stack spacing={1.25} sx={feedScrollListSx}>
						{itens.map((item) => {
							const { reportePrincipal } = item;
							const visual = resolverVisualReporte(reportePrincipal);
							const usuarioParticipou =
								Boolean(usuarioAtualId) && item.autorIds.includes(usuarioAtualId!);
							const ehRecemCriado =
								reporteRecemCriadoId != null &&
								item.reporteIds.includes(reporteRecemCriadoId);
							const votoRegistrado =
								item.reporteIds
									.map((id) => votosUsuario?.[id])
									.find((v): v is TipoConfirmacao => Boolean(v)) ?? null;
							const votandoNoGrupo = item.reporteIds.some((id) => votandoIds.has(id));
							const podeVotar =
								!usuarioParticipou && votoRegistrado === null && !votandoNoGrupo;

							return (
								<Paper
									key={item.chaveGrupo}
									variant="outlined"
									sx={getCardReporteSx(ehRecemCriado)}
								>
									<Stack spacing={1}>
										<Stack
											direction="row"
											spacing={1}
											sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}
										>
											<Box>
												<Button
													size="small"
													variant="text"
													onClick={() => {
														onSelecionarAlvo(item);
														onClose();
													}}
													sx={{ fontWeight: 700, p: 0, minWidth: 0, textAlign: 'left' }}
												>
													{item.tituloAlvo}
												</Button>
												<Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
													{item.subtituloAlvo}
												</Typography>
											</Box>

											<Stack
												direction="row"
												spacing={0.5}
												sx={{ flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}
											>
												{ehRecemCriado && (
													<Chip size="small" color="primary" label="Seu reporte" />
												)}
												{item.distanciaTexto && (
													<Chip
														size="small"
														label={item.distanciaTexto}
														color={item.naEstacao ? 'success' : 'default'}
														variant="outlined"
													/>
												)}
											</Stack>
										</Stack>

										<Box
											sx={{
												p: 1,
												borderRadius: 1.5,
												bgcolor: visual.bgColor,
												border: `1px solid ${visual.borderColor}`,
											}}
										>
											<Stack
												direction="row"
												spacing={1}
												sx={{ alignItems: 'center', justifyContent: 'space-between' }}
											>
												<Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
													<StatusIcon
														iconKey={visual.iconKey}
														color={visual.color}
														fontSize="small"
													/>
													<Typography variant="body2" sx={{ fontWeight: 700 }}>
														{visual.label}
													</Typography>
												</Stack>
												<Typography variant="caption" color="text.secondary">
													{formatarTempoRestante(reportePrincipal.data_hora_expiracao, agoraMs)}
												</Typography>
											</Stack>

											<Stack
												direction="row"
												spacing={1}
												sx={{
													alignItems: 'center',
													justifyContent: 'space-between',
													mt: 0.75,
												}}
											>
												<Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
													<Group sx={{ fontSize: 15, color: 'text.secondary' }} />
													<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
														{item.quantidadeReportes > 1
															? `${item.quantidadeReportes} passageiros reportaram`
															: '1 passageiro reportou'}
														{' · '}
														{item.confiancaCombinada}% confiança
													</Typography>
												</Stack>
											</Stack>

											{!usuarioParticipou && votoRegistrado !== null && (
												<Stack
													direction="row"
													spacing={0.5}
													sx={{
														alignItems: 'center',
														justifyContent: 'flex-end',
														mt: 1,
														color:
															votoRegistrado === TipoConfirmacao.CONFIRMAR
																? 'success.main'
																: 'error.main',
													}}
												>
													{votoRegistrado === TipoConfirmacao.CONFIRMAR ? (
														<CheckCircleOutlined sx={{ fontSize: 16 }} />
													) : (
														<ThumbDownAltOutlined sx={{ fontSize: 16 }} />
													)}
													<Typography variant="caption" sx={{ fontWeight: 700 }}>
														{votoRegistrado === TipoConfirmacao.CONFIRMAR
															? 'Você confirmou este reporte'
															: 'Você discordou deste reporte'}
													</Typography>
												</Stack>
											)}

											{!usuarioParticipou && votoRegistrado === null && (
												<Stack
													direction="row"
													spacing={1}
													sx={{ justifyContent: 'flex-end', mt: 1 }}
												>
													<Button
														size="small"
														variant="outlined"
														disabled={!podeVotar}
														startIcon={<ThumbUpAltOutlined fontSize="inherit" />}
														onClick={() =>
															onConfirmarGrupo(item.reporteIds, TipoConfirmacao.CONFIRMAR)
														}
													>
														Confirmar
													</Button>
													<Button
														size="small"
														variant="outlined"
														color="error"
														disabled={!podeVotar}
														startIcon={<ThumbDownAltOutlined fontSize="inherit" />}
														onClick={() =>
															onConfirmarGrupo(item.reporteIds, TipoConfirmacao.DISCORDAR)
														}
													>
														Discordar
													</Button>
												</Stack>
											)}
										</Box>
									</Stack>
								</Paper>
							);
						})}
					</Stack>
				)}
			</Stack>
		</Popover>
	);
}
