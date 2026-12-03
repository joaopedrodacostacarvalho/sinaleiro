import { useState } from 'react';
import {
	Badge,
	BottomNavigation,
	BottomNavigationAction,
	Fab,
	Paper,
	Stack,
	useTheme,
} from '@mui/material';
import {
	AccessTime,
	AddCircle,
	Campaign,
	MyLocation,
} from '@mui/icons-material';
import type { TipoConfirmacao } from '../api/types';
import type { EscopoFeedReportes } from '../constants/reportesFeed';
import type { ItemFeedReporte } from '../hooks/useFeedReportesAtivos';
import { FeedReportesAtivos } from './feed-reportes/FeedReportesAtivos';
import { HorariosMetrorecPopover } from './HorariosMetrorecPopover';

export interface NavegacaoInferiorMapaProps {
	isMobile: boolean;
	drawerAberto: boolean;
	feedAberto: boolean;
	escopoFeed: EscopoFeedReportes;
	itensFeed: ItemFeedReporte[];
	totalProximos: number;
	totalReportesAtivos: number;
	reporteRecemCriadoId: string | null;
	exibindoDicaOnboarding: boolean;
	loadingReportes: boolean;
	erroReportes: string | null;
	usuarioAtualId?: string;
	votosUsuario?: Record<string, TipoConfirmacao>;
	votandoIds: Set<string>;
	agoraMs: number;
	onChangeEscopoFeed: (novoEscopo: EscopoFeedReportes) => void;
	onAbrirReportes: () => void;
	onFecharReportes: () => void;
	onConfirmarGrupo: (reporteIds: string[], tipo: TipoConfirmacao) => void;
	onSelecionarAlvoFeed: (item: ItemFeedReporte) => void;
	onAbrirReporte: () => void;
	onCentralizarGPS: () => void;
}

export function NavegacaoInferiorMapa({
	isMobile,
	drawerAberto,
	feedAberto,
	escopoFeed,
	itensFeed,
	totalProximos,
	totalReportesAtivos,
	reporteRecemCriadoId,
	exibindoDicaOnboarding,
	loadingReportes,
	erroReportes,
	usuarioAtualId,
	votosUsuario,
	votandoIds,
	agoraMs,
	onChangeEscopoFeed,
	onAbrirReportes,
	onFecharReportes,
	onConfirmarGrupo,
	onSelecionarAlvoFeed,
	onAbrirReporte,
	onCentralizarGPS,
}: NavegacaoInferiorMapaProps) {
	const theme = useTheme();
	const [reportesAnchorEl, setReportesAnchorEl] = useState<HTMLElement | null>(null);
	const [horarioAnchorEl, setHorarioAnchorEl] = useState<HTMLElement | null>(null);
	const [horariosAberto, setHorariosAberto] = useState(false);

	if (!isMobile) {
		return (
			<Stack
				direction="row"
				spacing={1.5}
				sx={{
					position: 'fixed',
					bottom: 20,
					right: 16,
					zIndex: 1000,
				}}
			>
				<Fab variant="extended" color="primary" sx={{
					fontWeight: 800,
				}} onClick={() => {
					onFecharReportes();
					setHorariosAberto(false);
					onAbrirReporte();
				}}>
					<AddCircle sx={{ mr: 1 }} />
					Novo Reporte
				</Fab>

				<Fab color="default" aria-label="Minha localização" onClick={onCentralizarGPS}>
					<MyLocation />
				</Fab>
			</Stack>
		);
	}

	const valorAtivo = drawerAberto
		? 'novo-reporte'
		: feedAberto
			? 'reportes'
			: horariosAberto
				? 'horarios'
				: false;

	return (
		<>
			<Fab
				size="medium"
				color="default"
				aria-label="Minha localização"
				onClick={onCentralizarGPS}
				sx={{
					position: 'fixed',
					bottom: 88,
					right: 16,
					zIndex: 1000,
				}}
			>
				<MyLocation />
			</Fab>

			<Paper
				elevation={8}
				sx={{
					position: 'fixed',
					bottom: 0,
					left: 0,
					right: 0,
					zIndex: theme.zIndex.appBar,
					borderTop: '1px solid',
					borderColor: 'divider',
					pb: 'env(safe-area-inset-bottom)',
				}}
			>
				<BottomNavigation showLabels value={valorAtivo} sx={{ height: 64 }}>
					<BottomNavigationAction
						ref={setReportesAnchorEl}
						value="reportes"
						label="Reportes"
						icon={
							<Badge
								badgeContent={totalReportesAtivos}
								color="warning"
								max={99}
								invisible={totalReportesAtivos === 0}
							>
								<Campaign />
							</Badge>
						}
						onClick={(e) => {
							setReportesAnchorEl(e.currentTarget);
							setHorariosAberto(false);
							onAbrirReportes();
						}}
					/>

					<BottomNavigationAction
						value="novo-reporte"
						label="Novo reporte"
						icon={<AddCircle fontSize="medium" />}
						onClick={() => {
							onFecharReportes();
							setHorariosAberto(false);
							onAbrirReporte();
						}}
						sx={{
							color: 'primary.main',
							'& .MuiBottomNavigationAction-label': {
								fontWeight: 800,
								fontSize: '0.78rem',
							},
						}}
					/>

					<BottomNavigationAction
						ref={setHorarioAnchorEl}
						value="horarios"
						label="Horários"
						icon={<AccessTime />}
						onClick={(e) => {
							setHorarioAnchorEl(e.currentTarget);
							onFecharReportes();
							setHorariosAberto(true);
						}}
					/>
				</BottomNavigation>
			</Paper>

			<FeedReportesAtivos
				open={feedAberto}
				anchorEl={reportesAnchorEl}
				anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
				transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
				escopo={escopoFeed}
				itens={itensFeed}
				totalProximos={totalProximos}
				totalTodos={totalReportesAtivos}
				reporteRecemCriadoId={reporteRecemCriadoId}
				exibindoDicaOnboarding={exibindoDicaOnboarding}
				loading={loadingReportes}
				error={erroReportes}
				usuarioAtualId={usuarioAtualId}
				votosUsuario={votosUsuario}
				votandoIds={votandoIds}
				agoraMs={agoraMs}
				onChangeEscopo={onChangeEscopoFeed}
				onClose={onFecharReportes}
				onConfirmarGrupo={onConfirmarGrupo}
				onSelecionarAlvo={onSelecionarAlvoFeed}
			/>

			<HorariosMetrorecPopover
				open={horariosAberto}
				anchorEl={horarioAnchorEl}
				anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
				transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
				onClose={() => setHorariosAberto(false)}
			/>
		</>
	);
}
