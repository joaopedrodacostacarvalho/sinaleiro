import { useState } from 'react';
import {
	AppBar,
	Avatar,
	Badge,
	Box,
	Button,
	Chip,
	Divider,
	IconButton,
	Menu,
	MenuItem,
	Toolbar,
	Tooltip,
	Typography,
	useTheme,
} from '@mui/material';
import {
	AccessTime,
	Campaign,
	Refresh,
	WorkspacePremium,
} from '@mui/icons-material';
import type { User } from 'firebase/auth';
import type { PerfilPassageiro } from '../api/mapa';
import type { TipoConfirmacao } from '../api/types';
import type { EscopoFeedReportes } from '../constants/reportesFeed';
import type { ItemFeedReporte } from '../hooks/useFeedReportesAtivos';
import { FeedReportesAtivos } from './feed-reportes/FeedReportesAtivos';
import { HorariosMetrorecPopover } from './HorariosMetrorecPopover';

export interface SinaleiroAppBarProps {
	user: User | null;
	perfil: PerfilPassageiro | null;
	sseConectado: boolean;
	isMobile: boolean;
	feedAberto: boolean;
	escopoFeed: EscopoFeedReportes;
	itensFeed: ItemFeedReporte[];
	totalProximos: number;
	totalReportesAtivos: number;
	reporteRecemCriadoId: string | null;
	exibindoDicaOnboarding: boolean;
	loadingReportesProximos: boolean;
	erroReportesProximos: string | null;
	votandoIds: Set<string>;
	votosUsuario?: Record<string, TipoConfirmacao>;
	agoraMs: number;
	onChangeEscopoFeed: (novoEscopo: EscopoFeedReportes) => void;
	onAbrirReportesProximos: () => void;
	onFecharReportesProximos: () => void;
	onConfirmarGrupo: (reporteIds: string[], tipo: TipoConfirmacao) => void;
	onSelecionarAlvoFeed: (item: ItemFeedReporte) => void;
	onRefresh: () => void;
	onSignOut: () => Promise<void>;
}

export function SinaleiroAppBar({
	user,
	perfil,
	sseConectado,
	isMobile,
	feedAberto,
	escopoFeed,
	itensFeed,
	totalProximos,
	totalReportesAtivos,
	reporteRecemCriadoId,
	exibindoDicaOnboarding,
	loadingReportesProximos,
	erroReportesProximos,
	votandoIds,
	votosUsuario,
	agoraMs,
	onChangeEscopoFeed,
	onAbrirReportesProximos,
	onFecharReportesProximos,
	onConfirmarGrupo,
	onSelecionarAlvoFeed,
	onRefresh,
	onSignOut,
}: SinaleiroAppBarProps) {
	const theme = useTheme();
	const [proximosAnchorEl, setProximosAnchorEl] = useState<HTMLElement | null>(null);
	const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
	const [horarioAnchor, setHorarioAnchor] = useState<HTMLElement | null>(null);

	const reputacaoAtual = perfil?.usuario.reputacao ?? 0;

	const urlValida =
		user?.photoURL &&
			(user.photoURL.startsWith('http://') || user.photoURL.startsWith('https://'))
			? user.photoURL
			: undefined;

	const [avatarUrlComFalha, setAvatarUrlComFalha] = useState<string | null>(null);
	const avatarFalhou = Boolean(urlValida && avatarUrlComFalha === urlValida);

	const avatarUrlSegura = avatarFalhou ? undefined : urlValida;
	const inicialFallback =
		perfil?.usuario.nome?.trim()?.[0]?.toUpperCase() ??
		user?.displayName?.trim()?.[0]?.toUpperCase() ??
		user?.email?.trim()?.[0]?.toUpperCase() ??
		'P';

	return (
		<AppBar
			position="fixed"
			color="default"
			elevation={2}
			sx={{ zIndex: theme.zIndex.drawer + 1 }}
		>
			<Toolbar
				disableGutters
				sx={{
					px: { xs: 1.5, sm: 2 },
					gap: { xs: 0.75, sm: 1 },
					minHeight: { xs: 56, sm: 64 },
				}}
			>
				<Box
					component="img"
					src="/sinaleiro-logo.png"
					alt="Sinaleiro"
					sx={{
						width: { xs: 26, sm: 30 },
						height: { xs: 26, sm: 30 },
						objectFit: 'contain',
						flexShrink: 0,
					}}
				/>
				<Typography
					variant="h6"
					sx={{
						fontWeight: 800,
						letterSpacing: -0.5,
						fontSize: { xs: '1.05rem', sm: '1.25rem' },
						flexShrink: 0,
					}}
				>
					Sinaleiro
				</Typography>

				<Tooltip
					title={
						sseConectado
							? 'Conectado em tempo real (SSE ativo)'
							: 'Atualização periódica ativa (reconectando SSE...)'
					}
				>
					<Chip
						size="small"
						variant="outlined"
						color={sseConectado ? 'success' : 'default'}
						label={sseConectado ? 'Ao vivo' : 'Offline'}
						sx={{
							height: 22,
							flexShrink: 0,
							'& .MuiChip-label': {
								px: 0.75,
								fontSize: 10.5,
								fontWeight: 600,
							},
						}}
					/>
				</Tooltip>

				<Box sx={{ flexGrow: 1, minWidth: 2 }} />

				{!isMobile && (
					<>
						<Tooltip title="Ver e validar reportes ativos">
							<Badge
								badgeContent={totalReportesAtivos}
								color="warning"
								max={99}
								invisible={totalReportesAtivos === 0}
								sx={{ flexShrink: 0 }}
							>
								<Button
									ref={setProximosAnchorEl}
									onClick={onAbrirReportesProximos}
									size="small"
									variant={feedAberto ? 'contained' : 'outlined'}
									color="primary"
									startIcon={<Campaign fontSize="small" />}
									aria-label="Ver reportes ativos"
									sx={{
										borderRadius: 99,
										textTransform: 'none',
										fontWeight: 700,
										px: 1.5,
										py: 0.35,
										fontSize: 13,
										minWidth: 0,
									}}
								>
									Reportes
								</Button>
							</Badge>
						</Tooltip>


						<Tooltip title="Horários de operação (dez/2026)">
							<Badge
								color="warning"
								max={99}
								invisible={totalReportesAtivos === 0}
								sx={{ flexShrink: 0 }}
							>
								<Button
									onClick={(e) => setHorarioAnchor(e.currentTarget)}
									size="small"
									variant={horarioAnchor ? 'contained' : 'outlined'}
									color="primary"
									startIcon={<AccessTime fontSize="small" />}
									aria-label="Horários de operação do Metrorec"
									sx={{
										borderRadius: 99,
										textTransform: 'none',
										fontWeight: 700,
										px: 1.5,
										py: 0.35,
										fontSize: 13,
										minWidth: 0,
									}}
								>
									Horários
								</Button>
							</Badge>
						</Tooltip>

						<Tooltip title="Atualizar mapa">
							<IconButton
								onClick={onRefresh}
								size="small"
								aria-label="Atualizar mapa"
								sx={{ p: 0.75, flexShrink: 0 }}
							>
								<Refresh fontSize="small" />
							</IconButton>
						</Tooltip>

						<FeedReportesAtivos
							open={feedAberto}
							anchorEl={proximosAnchorEl}
							escopo={escopoFeed}
							itens={itensFeed}
							totalProximos={totalProximos}
							totalTodos={totalReportesAtivos}
							reporteRecemCriadoId={reporteRecemCriadoId}
							exibindoDicaOnboarding={exibindoDicaOnboarding}
							loading={loadingReportesProximos}
							error={erroReportesProximos}
							usuarioAtualId={perfil?.usuario.id}
							votandoIds={votandoIds}
							votosUsuario={votosUsuario}
							agoraMs={agoraMs}
							onChangeEscopo={onChangeEscopoFeed}
							onClose={onFecharReportesProximos}
							onConfirmarGrupo={onConfirmarGrupo}
							onSelecionarAlvo={onSelecionarAlvoFeed}
						/>

						<HorariosMetrorecPopover
							open={Boolean(horarioAnchor)}
							anchorEl={horarioAnchor}
							onClose={() => setHorarioAnchor(null)}
						/>
					</>
				)}

				<IconButton
					onClick={(e) => setMenuAnchor(e.currentTarget)}
					size="small"
					aria-label="Menu do passageiro"
					sx={{ p: 0.25, flexShrink: 0 }}
				>
					<Avatar
						src={avatarUrlSegura}
						alt={perfil?.usuario.nome ?? user?.displayName ?? 'Passageiro'}
						onError={() => setAvatarUrlComFalha(urlValida ?? null)}
						slotProps={{
							img: {
								referrerPolicy: 'no-referrer',
							},
						}}
						sx={{
							width: { xs: 32, sm: 32 },
							height: { xs: 32, sm: 32 },
							fontSize: 13,
							fontWeight: 700,
						}}
					>
						{inicialFallback}
					</Avatar>
				</IconButton>

				<Menu
					anchorEl={menuAnchor}
					open={Boolean(menuAnchor)}
					onClose={() => setMenuAnchor(null)}
					slotProps={{
						paper: {
							sx: { minWidth: 230, borderRadius: 2.5, mt: 0.5 },
						},
					}}
				>
					<Box sx={{ px: 2, py: 1.25 }}>
						<Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
							{perfil?.usuario.nome ?? user?.displayName ?? 'Passageiro'}
						</Typography>
						{user?.email && (
							<Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
								{user.email}
							</Typography>
						)}
						<Chip
							size="small"
							color="primary"
							variant="outlined"
							icon={<WorkspacePremium fontSize="small" />}
							label={`Reputação ${reputacaoAtual} pts`}
							sx={{ mt: 1, fontWeight: 600 }}
						/>
					</Box>
					<Divider />
					<MenuItem
						onClick={() => {
							setMenuAnchor(null);
							void onSignOut();
						}}
					>
						Sair
					</MenuItem>
				</Menu>
			</Toolbar>
		</AppBar>
	);
}
