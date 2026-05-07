import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  ArrowUpDown,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  Crown,
  Dumbbell,
  Eye,
  FileSignature,
  Flag,
  Footprints,
  Menu,
  Pencil,
  Shield,
  Shirt,
  Smile,
  Target,
  SlidersHorizontal,
  Trophy,
  UserMinus,
  WalletCards,
  Zap,
} from 'lucide-react-native';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getMyPlayerRoles,
  getMySquad,
  listPlayerForTransfer,
  releasePlayerFromSquad,
  updateMyPlayerRoles,
  updatePlayerProfile,
  type ClubPlayerRoles,
  type SquadPlayer,
  type SquadPlayerPosition,
  type SquadPlayerStatus,
} from '@/features/squad/api/squad-api';
import { ManagerNotificationsButton } from '@/features/notifications/components/manager-notifications-button';
import { getMyTactic } from '@/features/tactics/api/tactics-api';
import { AppText } from '@/shared/components/app-text';
import { GameTopButton, GameTopControls } from '@/shared/components/game-top-controls';
import { useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../../assets/backgroundnologo.png');

type PositionFilter = 'ALL' | 'DEF' | 'MID' | 'ATT' | SquadPlayerPosition;
type StatusFilter = 'ALL' | SquadPlayerStatus;
type SortMode = 'DEFAULT' | 'OVERALL_DESC' | 'OVERALL_ASC';
type SquadRole = 'GK' | 'DEF' | 'MID' | 'ATT';
type SquadIcon = typeof Shirt;
type PlayerRoleKey = 'C' | 'CFL' | 'CFP' | 'COR' | 'PEN';

type AttributeLine = {
  label: string;
  value: number;
  warn?: boolean;
};

type AttributeGroup = {
  icon: SquadIcon;
  lines: AttributeLine[];
  title: string;
};

const positionCycle: PositionFilter[] = ['ALL', 'GK', 'DEF', 'MID', 'ATT'];
const statusCycle: StatusFilter[] = ['ALL', 'AVAILABLE', 'INJURED', 'SUSPENDED', 'TIRED', 'RESERVE'];
const sortCycle: SortMode[] = ['DEFAULT', 'OVERALL_DESC', 'OVERALL_ASC'];

const roleLanes: { key: SquadRole; label: string; positions: SquadPlayerPosition[] }[] = [
  { key: 'GK', label: 'GARDIENS', positions: ['GK'] },
  { key: 'DEF', label: 'DÉFENSEURS', positions: ['RB', 'CB', 'LB', 'RWB', 'LWB'] },
  { key: 'MID', label: 'MILIEUX', positions: ['DM', 'CM', 'AM', 'RM', 'LM'] },
  { key: 'ATT', label: 'ATTAQUANTS', positions: ['RW', 'LW', 'ST'] },
];

const positionLabels: Record<SquadPlayerPosition, string> = {
  AM: 'MOC',
  CB: 'DC',
  CM: 'MC',
  DM: 'MDC',
  GK: 'GB',
  LB: 'DG',
  LM: 'MG',
  LW: 'AG',
  LWB: 'PIG',
  RB: 'DD',
  RM: 'MD',
  RW: 'AD',
  RWB: 'PIG',
  ST: 'BU',
};

const statusLabels: Record<SquadPlayerStatus, string> = {
  AVAILABLE: 'Disponible',
  INJURED: 'Blessé',
  RESERVE: 'Réserve',
  SUSPENDED: 'Suspendu',
  TIRED: 'Fatigué',
};

const statusTone: Record<SquadPlayerStatus, string> = {
  AVAILABLE: '#8DEB2F',
  INJURED: '#FF515D',
  RESERVE: '#AEBAD0',
  SUSPENDED: '#FFB428',
  TIRED: '#FFB428',
};

export function SquadScreen() {
  const scale = useGameScale();
  const queryClient = useQueryClient();
  const [positionFilter, setPositionFilter] = useState<PositionFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [sortMode, setSortMode] = useState<SortMode>('DEFAULT');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [editPlayer, setEditPlayer] = useState<{ displayName: string; jerseyNumber: string; player: SquadPlayer } | null>(
    null,
  );
  const [rolesModalVisible, setRolesModalVisible] = useState(false);
  const [roleSelections, setRoleSelections] = useState<Partial<Omit<ClubPlayerRoles, 'clubId'>>>({});

  const { data, error, isLoading } = useQuery({
    queryKey: ['my-squad'],
    queryFn: getMySquad,
  });
  const { data: rolesData } = useQuery({
    queryKey: ['my-player-roles'],
    queryFn: getMyPlayerRoles,
  });
  const { data: tacticData } = useQuery({
    queryKey: ['my-tactic'],
    queryFn: getMyTactic,
  });
  const updatePlayerMutation = useMutation({
    mutationFn: ({ displayName, jerseyNumber, playerId }: { displayName: string; jerseyNumber: number; playerId: string }) =>
      updatePlayerProfile(playerId, { displayName, jerseyNumber }),
    onSuccess(response) {
      queryClient.setQueryData(['my-squad'], (current: typeof data | undefined) =>
        current
          ? {
              players: current.players.map((player) =>
                player.id === response.player.id ? response.player : player,
              ),
              teamOverall: current.teamOverall,
            }
          : current,
      );
      setSelectedPlayerId(response.player.id);
      setEditPlayer(null);
      void queryClient.invalidateQueries({ queryKey: ['my-squad'] });
      void queryClient.invalidateQueries({ queryKey: ['my-tactic'] });
    },
  });
  const listPlayerMutation = useMutation({
    mutationFn: ({ askingPriceMinor, playerId }: { askingPriceMinor: number; playerId: string }) =>
      listPlayerForTransfer(playerId, { askingPriceMinor }),
    onSuccess(response) {
      queryClient.setQueryData(['my-squad'], (current: typeof data | undefined) =>
        current
          ? {
              players: current.players.map((player) =>
                player.id === response.player.id ? response.player : player,
              ),
              teamOverall: current.teamOverall,
            }
          : current,
      );
      setSelectedPlayerId(response.player.id);
      void queryClient.invalidateQueries({ queryKey: ['transfer-market'] });
    },
  });
  const releasePlayerMutation = useMutation({
    mutationFn: (playerId: string) => releasePlayerFromSquad(playerId),
    onSuccess(response) {
      queryClient.setQueryData(['my-squad'], (current: typeof data | undefined) =>
        current
          ? {
              players: current.players.filter((player) => player.id !== response.playerId),
              teamOverall: current.teamOverall,
            }
          : current,
      );
      if (selectedPlayerId === response.playerId) {
        setSelectedPlayerId(null);
      }
      void queryClient.invalidateQueries({ queryKey: ['my-tactic'] });
      void queryClient.invalidateQueries({ queryKey: ['my-player-roles'] });
      void queryClient.invalidateQueries({ queryKey: ['transfer-market'] });
    },
  });
  const updateRolesMutation = useMutation({
    mutationFn: updateMyPlayerRoles,
    onSuccess(response) {
      queryClient.setQueryData(['my-player-roles'], response);
      setRoleSelections(response.roles);
      setRolesModalVisible(false);
    },
  });

  const players = useMemo(() => data?.players ?? [], [data?.players]);
  const squadStats = useMemo(() => getSquadStats(players), [players]);
  const teamOverall = data?.teamOverall ?? squadStats.averageOverall;
  const filteredPlayers = useMemo(
    () =>
      players.filter(
        (player) =>
          matchesPositionFilter(player, positionFilter) && matchesStatusFilter(player, statusFilter),
      ),
    [players, positionFilter, statusFilter],
  );
  const sortedPlayers = useMemo(
    () => sortPlayersForScreen(filteredPlayers, sortMode),
    [filteredPlayers, sortMode],
  );
  const roleGroups = useMemo(() => groupPlayersByRole(sortedPlayers), [sortedPlayers]);
  const selectedPlayer =
    sortedPlayers.find((player) => player.id === selectedPlayerId) ?? sortedPlayers[0] ?? null;
  const clubName = players[0]?.clubName ?? 'Club';
  const isCompactLandscape = scale.isLandscape;
  const playerById = useMemo(() => new Map(players.map((player) => [player.id, player])), [players]);
  const starterIds = useMemo(
    () => new Set((tacticData?.tactic.slots ?? []).map((slot) => slot.playerId).filter(Boolean) as string[]),
    [tacticData?.tactic.slots],
  );
  const starters = useMemo(
    () => players.filter((player) => starterIds.size === 0 || starterIds.has(player.id)),
    [players, starterIds],
  );

  useEffect(() => {
    if (rolesModalVisible && rolesData?.roles) {
      setRoleSelections(rolesData.roles);
    }
  }, [rolesData?.roles, rolesModalVisible]);

  const openRolesModal = () => {
    setRoleSelections(rolesData?.roles ?? {});
    setRolesModalVisible(true);
  };

  const cycleRole = (key: keyof Omit<ClubPlayerRoles, 'clubId'>) => {
    const currentId = roleSelections[key] ?? null;
    const nextPlayer = nextPlayerForRole(starters, currentId);
    setRoleSelections((current) => ({
      ...current,
      [key]: nextPlayer?.id ?? null,
    }));
  };

  const saveRoles = () => {
    updateRolesMutation.mutate(roleSelections);
  };
  const autoSelectRoles = () => {
    const selectedStarters = starters.length > 0 ? starters : players;
    setRoleSelections({
      captainId: selectedStarters.slice().sort((a, b) => b.age - a.age)[0]?.id ?? null,
      leftCornerTakerId: bestBy(selectedStarters, (player) => (player.attributes?.crossing ?? player.overall) + (player.attributes?.setPieces ?? 0)),
      longFreeKickTakerId: bestBy(selectedStarters, (player) => (player.attributes?.setPieces ?? player.overall) + (player.attributes?.finishing ?? 0)),
      penaltyTakerId: bestBy(selectedStarters, (player) => (player.attributes?.finishing ?? player.overall) + (player.morale ?? 0)),
      rightCornerTakerId: bestBy(selectedStarters, (player) => (player.attributes?.crossing ?? player.overall) + (player.attributes?.setPieces ?? 0)),
      shortFreeKickTakerId: bestBy(selectedStarters, (player) => (player.attributes?.setPieces ?? player.overall) + (player.attributes?.passing ?? 0)),
    });
  };
  const renewPlayerContract = (player: SquadPlayer) => {
    router.push({
      pathname: '/club/manager-office/contracts',
      params: { playerId: player.id },
    });
  };
  const listSelectedPlayerForTransfer = (player: SquadPlayer) => {
    const askingPriceMinor = Math.max(0, player.contract?.valueMinor ?? 0);
    Alert.alert(
      'Mettre en vente',
      `${player.displayName} sera visible sur le marché pour environ ${formatMoney(askingPriceMinor)}.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: () => listPlayerMutation.mutate({ askingPriceMinor, playerId: player.id }),
        },
      ],
    );
  };
  const releaseSelectedPlayer = (player: SquadPlayer) => {
    Alert.alert(
      'Libérer le joueur',
      `${player.displayName} quittera le club et deviendra joueur libre.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Libérer',
          style: 'destructive',
          onPress: () => releasePlayerMutation.mutate(player.id),
        },
      ],
    );
  };

  return (
    <ImageBackground
      testID="squad-background"
      resizeMode="cover"
      source={stadiumBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={['top','left','right']} style={styles.screen}>
        <GameTopControls
          left={<GameTopButton icon={Menu} label="Menu principal" scale={scale} />}
          right={<ManagerNotificationsButton iconSize={15} scale={scale} />}
          scale={scale}
          style={{ left: scale.sx(18), right: scale.sx(18), top: scale.sy(6) }}
        />

        <View
          testID="squad-content"
          style={[
            styles.content,
            {
              gap: scale.s(4),
              paddingBottom: scale.s(46),
              paddingHorizontal: scale.sx(18),
              paddingTop: scale.sy(3),
            },
          ]}>
          <View style={[styles.logoArea, { height: scale.s(42) }]}>
            <AppText style={styles.logoMain}>DZ</AppText>
            <View style={styles.logoTextBlock}>
              <AppText style={styles.logoFootball}>Football</AppText>
              <AppText style={styles.logoYear}>2026</AppText>
            </View>
            <View style={[styles.pageTitleRow, { gap: scale.s(8), marginTop: scale.s(-2) }]}>
              <View style={[styles.titleLine, { width: scale.s(28) }]} />
              <AppText style={styles.pageTitle}>Effectif</AppText>
              <View style={[styles.titleLine, { width: scale.s(28) }]} />
            </View>
          </View>

          <HudPanel style={[styles.clubHeader, { height: scale.s(54), paddingHorizontal: scale.s(8) }]}>
            <View style={[styles.crest, { height: scale.s(42), width: scale.s(42) }]}>
              <AppText style={styles.crestTop}>{clubName.slice(0, 6)}</AppText>
              <Shield color="#F7D57A" size={scale.s(17)} strokeWidth={2.4} />
              <AppText style={styles.crestBottom}>FC</AppText>
            </View>

            <View style={styles.clubIdentity}>
              <AppText numberOfLines={1} style={styles.clubName}>
                {clubName}
              </AppText>
              <AppText style={styles.clubMeta}>
                {players.length} joueurs <AppText style={styles.greenDot}>•</AppText> {`GEN équipe ${teamOverall}`}{' '}
                <AppText style={styles.greenDot}>•</AppText> 4-3-3
              </AppText>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Rôles des joueurs"
              onPress={openRolesModal}
              style={({ pressed }) => [
                styles.overviewButton,
                { minHeight: scale.s(36), minWidth: scale.s(126), paddingHorizontal: scale.s(8) },
                pressed && styles.pressed,
              ]}>
              <FileSignature color="#8DEB2F" size={scale.s(16)} strokeWidth={2.3} />
              <AppText style={styles.overviewText}>Rôles des joueurs</AppText>
              <ChevronRight color="#C4D3E4" size={scale.s(14)} strokeWidth={2.5} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Modifier tactique"
              onPress={() => router.push('/tactics')}
              style={({ pressed }) => [
                styles.overviewButton,
                { minHeight: scale.s(36), minWidth: scale.s(130), paddingHorizontal: scale.s(8) },
                pressed && styles.pressed,
              ]}>
              <SlidersHorizontal color="#8DEB2F" size={scale.s(17)} strokeWidth={2.3} />
              <AppText style={styles.overviewText}>Modifier tactique</AppText>
              <ChevronRight color="#C4D3E4" size={scale.s(14)} strokeWidth={2.5} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Vue d’ensemble"
              onPress={() => router.push('/squad-overview')}
              style={({ pressed }) => [
                styles.overviewButton,
                { minHeight: scale.s(36), minWidth: scale.s(136), paddingHorizontal: scale.s(8) },
                pressed && styles.pressed,
              ]}>
              <Shirt color="#EAF3FF" size={scale.s(18)} strokeWidth={2.3} />
              <AppText style={styles.overviewText}>
                Vue d’ensemble
              </AppText>
              <ChevronRight color="#C4D3E4" size={scale.s(15)} strokeWidth={2.5} />
            </Pressable>
          </HudPanel>

          {isLoading ? (
            <HudPanel style={styles.centerState}>
              <ActivityIndicator color="#8DEB2F" size="large" />
              <AppText style={styles.mutedText}>Chargement de l’effectif...</AppText>
            </HudPanel>
          ) : error ? (
            <HudPanel style={styles.centerState}>
              <AppText style={styles.errorText}>Impossible de charger l’effectif.</AppText>
            </HudPanel>
          ) : players.length === 0 ? (
            <HudPanel style={styles.centerState}>
              <Shirt color="#8DEB2F" size={34} strokeWidth={2.4} />
              <AppText style={styles.mutedText}>Aucun joueur dans cet effectif.</AppText>
            </HudPanel>
          ) : (
            <View
              testID="squad-workspace"
              style={[
                styles.workspace,
                { gap: scale.s(5) },
              ]}>
              <HudPanel
                testID="squad-roster-panel"
                style={[styles.rosterPanel, isCompactLandscape && styles.rosterPanelCompact]}>
                <View style={styles.filtersTopRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: positionFilter === 'ALL' && statusFilter === 'ALL' }}
                    onPress={() => {
                      setPositionFilter('ALL');
                      setStatusFilter('ALL');
                    }}
                    style={({ pressed }) => [
                      styles.mainFilterButton,
                      positionFilter === 'ALL' && statusFilter === 'ALL' && styles.mainFilterButtonActive,
                      pressed && styles.pressed,
                    ]}>
                    <AppText
                      style={[
                        styles.filterButtonText,
                        positionFilter === 'ALL' && statusFilter === 'ALL' && styles.filterButtonTextActive,
                      ]}>
                      Tous
                    </AppText>
                  </Pressable>

                  <FilterButton
                    label={`Poste: ${positionFilterLabel(positionFilter)}`}
                    onPress={() => setPositionFilter(nextFilter(positionCycle, positionFilter))}
                  />
                  <FilterButton
                    label={`Statut: ${statusFilterLabel(statusFilter)}`}
                    onPress={() => setStatusFilter(nextFilter(statusCycle, statusFilter))}
                  />

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Changer tri note globale"
                    onPress={() => setSortMode(nextFilter(sortCycle, sortMode))}
                    style={({ pressed }) => [styles.sortButton, pressed && styles.pressed]}>
                    <ArrowUpDown color="#C4D3E4" size={12} strokeWidth={2.4} />
                    <AppText style={styles.sortText}>{sortModeLabel(sortMode)}</AppText>
                    <ChevronDown color="#C4D3E4" size={12} strokeWidth={2.5} />
                  </Pressable>
                </View>

                <View style={styles.tableHeader}>
                  <AppText style={styles.colRole}>RÔLE</AppText>
                  <AppText style={styles.colPlayer}>JOUEUR</AppText>
                  <AppText style={styles.colNumber}>N°</AppText>
                  <AppText style={styles.colOverall}>GÉN</AppText>
                  <AppText style={styles.colSmall}>ÂGE</AppText>
                  <AppText style={styles.colMedium}>MORAL</AppText>
                  <AppText style={styles.colMedium}>FATIGUE</AppText>
                  <AppText style={styles.colSalary}>SALAIRE</AppText>
                  <AppText style={styles.colStatus}>STATUT</AppText>
                </View>

                {sortedPlayers.length === 0 ? (
                  <View style={styles.noResultState}>
                    <AppText style={styles.mutedText}>Aucun joueur ne correspond aux filtres.</AppText>
                  </View>
                ) : (
                  <ScrollView
                    testID="squad-players-scroll"
                    nestedScrollEnabled
                    style={styles.playersScroll}
                    contentContainerStyle={styles.playersScrollContent}
                    showsVerticalScrollIndicator={false}>
                    {roleLanes.map((lane) => (
                      <View key={lane.key} style={styles.roleSection}>
                        <AppText style={styles.roleTitle}>{lane.label}</AppText>
                        {roleGroups[lane.key].map((player) => (
                          <PlayerTableRow
                            key={player.id}
                            onPress={() => setSelectedPlayerId(player.id)}
                            player={player}
                            roles={rolesData?.roles ?? null}
                            selected={selectedPlayer?.id === player.id}
                          />
                        ))}
                      </View>
                    ))}
                  </ScrollView>
                )}
              </HudPanel>

              <HudPanel
                testID="squad-detail-panel"
                style={[styles.detailPanel, isCompactLandscape && styles.detailPanelCompact]}>
                {selectedPlayer && (
                  <ScrollView
                    testID="squad-detail-scroll"
                    nestedScrollEnabled
                    contentContainerStyle={[
                      styles.detailScrollContent,
                      isCompactLandscape && styles.detailScrollContentCompact,
                    ]}
                    showsVerticalScrollIndicator={false}>
                    <PlayerDetails
                      isCompact={isCompactLandscape}
                      onEdit={() =>
                        setEditPlayer({
                          displayName: selectedPlayer.displayName,
                          jerseyNumber: String(selectedPlayer.jerseyNumber ?? getJerseyNumber(selectedPlayer, players.findIndex((player) => player.id === selectedPlayer.id))),
                          player: selectedPlayer,
                        })
                      }
                      onListForTransfer={listSelectedPlayerForTransfer}
                      onRelease={releaseSelectedPlayer}
                      onRenew={renewPlayerContract}
                      player={selectedPlayer}
                      squadStats={squadStats}
                      squadIndex={Math.max(0, players.findIndex((player) => player.id === selectedPlayer.id))}
                    />
                  </ScrollView>
                )}
              </HudPanel>
            </View>
          )}
        </View>
        <PlayerEditModal
          busy={updatePlayerMutation.isPending}
          editPlayer={editPlayer}
          onChange={setEditPlayer}
          onClose={() => setEditPlayer(null)}
          onSave={() => {
            if (!editPlayer) {
              return;
            }
            updatePlayerMutation.mutate({
              displayName: editPlayer.displayName,
              jerseyNumber: Number(editPlayer.jerseyNumber),
              playerId: editPlayer.player.id,
            });
          }}
        />
        <PlayerRolesModal
          busy={updateRolesMutation.isPending}
          playerById={playerById}
          players={starters.length > 0 ? starters : players}
          roleSelections={roleSelections}
          visible={rolesModalVisible}
          onClose={() => setRolesModalVisible(false)}
          onAutoSelect={autoSelectRoles}
          onSelect={cycleRole}
          onSave={saveRoles}
        />
      </SafeAreaView>
    </ImageBackground>
  );
}

function HudPanel({
  children,
  style,
  testID,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  return (
    <View testID={testID} style={[styles.panel, style]}>
      {children}
    </View>
  );
}

function FilterButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.filterButton, pressed && styles.pressed]}>
      <AppText style={styles.filterButtonText}>{label}</AppText>
      <ChevronDown color="#C4D3E4" size={12} strokeWidth={2.5} />
    </Pressable>
  );
}

function PlayerTableRow({
  onPress,
  player,
  roles,
  selected,
}: {
  onPress: () => void;
  player: SquadPlayer;
  roles: ClubPlayerRoles | null;
  selected: boolean;
}) {
  const statusColor = statusTone[player.status];
  const playerRoles = getRoleBadgesForPlayer(player.id, roles);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={player.displayName}
      onPress={onPress}
      style={({ pressed }) => [
        styles.playerRow,
        selected && styles.playerRowSelected,
        pressed && styles.pressed,
      ]}>
      <View testID={`squad-player-role-cell-${player.id}`} style={styles.roleCell}>
        <AppText style={styles.playerPosition}>{positionLabels[player.position]}</AppText>
      </View>
      <View testID={`squad-player-name-cell-${player.id}`} style={styles.colPlayerContent}>
        {playerRoles.map((role) => (
          <RoleBadge key={role} role={role} />
        ))}
        <AppText numberOfLines={1} style={styles.playerName}>
          {player.displayName}
        </AppText>
      </View>
      <AppText style={styles.rowNumberText}>{player.jerseyNumber ?? '-'}</AppText>
      <View style={styles.overallCell}>
        <AppText style={styles.overallCellText}>{player.overall}</AppText>
      </View>
      <AppText style={styles.rowSmallText}>{player.age}</AppText>
      <AppText style={[styles.rowMediumText, { color: getMoraleColor(player.morale) }]}>
        {player.morale}%
      </AppText>
      <AppText style={[styles.rowMediumText, { color: getFatigueColor(player.fatigue) }]}>
        {player.fatigue}%
      </AppText>
      <AppText numberOfLines={1} style={styles.salaryText}>
        {formatMoney(player.contract?.salaryMinor ?? 0)}
      </AppText>
      <View style={[styles.statusBadge, { borderColor: `${statusColor}66` }]}>
        <AppText style={[styles.statusBadgeText, { color: statusColor }]}>{statusLabels[player.status]}</AppText>
      </View>
    </Pressable>
  );
}

function PlayerDetails({
  isCompact,
  onEdit,
  onListForTransfer,
  onRelease,
  onRenew,
  player,
  squadIndex,
  squadStats,
}: {
  isCompact: boolean;
  onEdit: () => void;
  onListForTransfer: (player: SquadPlayer) => void;
  onRelease: (player: SquadPlayer) => void;
  onRenew: (player: SquadPlayer) => void;
  player: SquadPlayer;
  squadIndex: number;
  squadStats: ReturnType<typeof getSquadStats>;
}) {
  const name = splitName(player.displayName);
  const attributes = buildAttributeGroups(player);
  const trendTags = player.ratingTrendTags ?? [];
  const contractSection = (
    <View
      testID="squad-contract-section"
      style={[styles.contractGrid, isCompact && styles.contractGridCompact]}>
      <ContractItem
        compact={isCompact}
        icon={CalendarDays}
        label="Fin de contrat"
        value={formatContractDate(player.contract?.expiresAt)}
      />
      <ContractItem
        compact={isCompact}
        icon={WalletCards}
        label="Salaire"
        value={formatMoney(player.contract?.salaryMinor ?? 0)}
      />
      <ContractItem
        compact={isCompact}
        icon={CircleDollarSign}
        label="Valeur"
        value={formatCompactMoney(player.contract?.valueMinor ?? 0)}
      />
      <ContractItem
        compact={isCompact}
        icon={Trophy}
        label="Clause"
        value={formatCompactMoney(player.contract?.releaseClauseMinor ?? 0)}
      />
    </View>
  );
  const attributesSection = (
    <View testID="squad-attributes-section" style={styles.attributesSection}>
      <View style={styles.attributesHeader}>
        <AppText style={styles.attributesTitle}>ATTRIBUTS CLÉS</AppText>
        <AppText style={styles.attributesMeta}>
          Moy. équipe {squadStats.averageOverall} GEN
        </AppText>
      </View>
      <View style={[styles.attributesGrid, isCompact && styles.attributesGridCompact]}>
        {attributes.map((group) => (
          <AttributeCard compact={isCompact} key={group.title} group={group} />
        ))}
      </View>
    </View>
  );

  return (
    <>
      <View style={[styles.playerHero, isCompact && styles.playerHeroCompact]}>
        <View style={[styles.jersey, isCompact && styles.jerseyCompact]}>
          <Shirt color="#8DEB2F" size={isCompact ? 46 : 96} strokeWidth={1.6} />
          <View style={[styles.jerseyTextLayer, isCompact && styles.jerseyTextLayerCompact]}>
            <AppText style={[styles.jerseyNumber, isCompact && styles.jerseyNumberCompact]}>
              {getJerseyNumber(player, squadIndex)}
            </AppText>
            <AppText style={[styles.jerseyPosition, isCompact && styles.jerseyPositionCompact]}>
              {positionLabels[player.position]}
            </AppText>
          </View>
        </View>

        <View style={styles.playerIdentity}>
          <AppText numberOfLines={1} style={styles.playerLastName}>
            {name.first} {name.last}
          </AppText>
          <AppText style={styles.playerRoleLine}>
            {positionLongLabel(player.position)} ({positionLabels[player.position]})
          </AppText>

          <View style={styles.ratingLine}>
            <View style={styles.ratingCircle}>
              <AppText style={styles.ratingValue}>{player.overall}</AppText>
            </View>
            <View>
              <AppText style={styles.potentialValue}>{player.potential}</AppText>
              <AppText style={styles.ratingCaption}>POTENTIEL</AppText>
            </View>
          </View>
        </View>

        <View style={styles.playerActions}>
          <PlayerActionButton icon={Pencil} label="Modifier le joueur" onPress={onEdit} tone="#8DEB2F" />
          <PlayerActionButton icon={Dumbbell} label="Entrainer le joueur" />
          <PlayerActionButton icon={UserMinus} label="Libérer le joueur" onPress={() => onRelease(player)} playerName={player.displayName} tone="#FFB428" />
          <PlayerActionButton icon={CircleDollarSign} label={player.isTransferListed ? 'Déjà en vente' : 'Vendre le joueur'} onPress={() => onListForTransfer(player)} playerName={player.displayName} tone="#8DEB2F" />
          <PlayerActionButton icon={FileSignature} label="Renouveler contrat" onPress={() => onRenew(player)} playerName={player.displayName} tone="#EAF3FF" />
        </View>

        <View style={[styles.statusStack, isCompact && styles.statusStackCompact]}>
          <View style={styles.availabilityPill}>
            <View style={[styles.statusDot, { backgroundColor: statusTone[player.status] }]} />
            <AppText style={[styles.availabilityText, { color: statusTone[player.status] }]}>
              {statusLabels[player.status]}
            </AppText>
          </View>
          <DetailMetric icon={Smile} label="Moral" value={`${player.morale}%`} tone={getMoraleColor(player.morale)} />
          <DetailMetric
            icon={Zap}
            label="Fatigue"
            value={`${player.fatigue}%`}
            tone={getFatigueColor(player.fatigue)}
          />
          <DetailMetric icon={Shield} label="Situation" value={player.status === 'RESERVE' ? 'Réserve' : 'Titulaire'} />
        </View>
      </View>

      {isCompact && (
        <View style={styles.compactDetailMetrics}>
          <View style={styles.availabilityPillCompact}>
            <View style={[styles.statusDot, { backgroundColor: statusTone[player.status] }]} />
            <AppText style={[styles.availabilityText, { color: statusTone[player.status] }]}>
              {statusLabels[player.status]}
            </AppText>
          </View>
          <AppText style={styles.compactMetricText}>Moral {player.morale}%</AppText>
          <AppText style={styles.compactMetricText}>Fatigue {player.fatigue}%</AppText>
        </View>
      )}

      <View style={styles.profileSection}>
        <View style={styles.profileRow}>
          <View style={styles.profileLabelRow}>
            <Footprints color="#AEBAD0" size={isCompact ? 10 : 15} strokeWidth={2.4} />
            <AppText style={[styles.profileLabel, isCompact && styles.profileLabelCompact]}>Pied fort</AppText>
          </View>
          <View style={styles.footPills}>
            <PreferredFootPill
              active={player.preferredFoot === 'LEFT' || player.preferredFoot === 'BOTH'}
              compact={isCompact}
              label="Gauche"
              testID="preferred-foot-left"
            />
            <PreferredFootPill
              active={player.preferredFoot === 'RIGHT' || player.preferredFoot === 'BOTH'}
              compact={isCompact}
              label="Droit"
              testID="preferred-foot-right"
            />
          </View>
        </View>
        <View style={styles.profileRow}>
          <View style={styles.profileLabelRow}>
            <Smile color="#AEBAD0" size={isCompact ? 10 : 15} strokeWidth={2.4} />
            <AppText style={[styles.profileLabel, isCompact && styles.profileLabelCompact]}>Personnalité</AppText>
          </View>
          <AppText style={[styles.profileValue, isCompact && styles.profileValueCompact]}>
            {personalityLabel(player.personality)}
          </AppText>
        </View>
      </View>

      {trendTags.length > 0 && (
        <View style={styles.trendTagRow}>
          {trendTags.slice(0, 5).map((tag) => (
            <View key={tag} style={styles.trendTag}>
              <AppText style={styles.trendTagText}>{tag}</AppText>
            </View>
          ))}
        </View>
      )}

      {contractSection}
      {attributesSection}
    </>
  );
}

function PreferredFootPill({
  active,
  compact,
  label,
  testID,
}: {
  active: boolean;
  compact: boolean;
  label: string;
  testID: string;
}) {
  return (
    <View
      testID={testID}
      style={[styles.footPill, compact && styles.footPillCompact, active && styles.footPillActive]}>
      <Footprints color={active ? '#8DEB2F' : '#AEBAD0'} size={compact ? 9 : 13} strokeWidth={2.4} />
      <AppText style={[styles.footPillText, active && styles.footPillTextActive, compact && styles.footPillTextCompact]}>
        {label}
      </AppText>
    </View>
  );
}

function PlayerActionButton({
  icon: Icon,
  label,
  onPress,
  playerName,
  tone = '#EAF3FF',
}: {
  icon: SquadIcon;
  label: string;
  onPress?: () => void;
  playerName?: string;
  tone?: string;
}) {
  const accessibilityLabel = playerName ? `${label} ${playerName}` : label;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={styles.playerActionButton}>
      <Icon color={tone} size={11} strokeWidth={2.5} />
      <AppText numberOfLines={1} style={[styles.playerActionText, { color: tone }]}>
        {label}
      </AppText>
    </Pressable>
  );
}

function DetailMetric({
  icon: Icon,
  label,
  tone = '#EAF3FF',
  value,
}: {
  icon: SquadIcon;
  label: string;
  tone?: string;
  value: string;
}) {
  return (
    <View style={styles.detailMetric}>
      <Icon color="#AEBAD0" size={16} strokeWidth={2.4} />
      <AppText style={styles.detailMetricLabel}>{label}</AppText>
      <AppText style={[styles.detailMetricValue, { color: tone }]}>{value}</AppText>
    </View>
  );
}

function ContractItem({
  compact,
  icon: Icon,
  label,
  value,
}: {
  compact?: boolean;
  icon: SquadIcon;
  label: string;
  value: string;
}) {
  return (
    <View style={[styles.contractItem, compact && styles.contractItemCompact]}>
      <Icon color="#AEBAD0" size={compact ? 10 : 17} strokeWidth={2.4} />
      <AppText style={[styles.contractLabel, compact && styles.contractLabelCompact]}>{label}</AppText>
      <AppText numberOfLines={1} style={[styles.contractValue, compact && styles.contractValueCompact]}>
        {value}
      </AppText>
    </View>
  );
}

function AttributeCard({ compact = false, group }: { compact?: boolean; group: AttributeGroup }) {
  const Icon = group.icon;
  const lines = group.lines;

  return (
    <View style={[styles.attributeCard, compact && styles.attributeCardCompact]}>
      <View style={[styles.attributeTitleRow, compact && styles.attributeTitleRowCompact]}>
        <View style={[styles.attributeIcon, compact && styles.attributeIconCompact]}>
          <Icon color="#8DEB2F" size={compact ? 9 : 16} strokeWidth={2.5} />
        </View>
        <AppText style={[styles.attributeCardTitle, compact && styles.attributeCardTitleCompact]}>
          {group.title}
        </AppText>
      </View>
      {lines.map((line) => (
        <View key={line.label} style={[styles.attributeLine, compact && styles.attributeLineCompact]}>
          <View style={styles.attributeLabelRow}>
            <AppText style={[styles.attributeLabel, compact && styles.attributeLabelCompact]}>
              {line.label}
            </AppText>
            <AppText
              style={[
                styles.attributeValue,
                compact && styles.attributeValueCompact,
                line.warn && styles.attributeValueWarn,
              ]}>
              {line.value}
            </AppText>
          </View>
          <View style={[styles.attributeTrack, compact && styles.attributeTrackCompact]}>
            <View
              style={[
                styles.attributeFill,
                line.warn && styles.attributeFillWarn,
                { width: `${clamp(line.value, 0, 100)}%` },
              ]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

function RoleBadge({ role }: { role: PlayerRoleKey }) {
  const Icon = role === 'C' ? Crown : role === 'PEN' ? Target : role === 'COR' ? Flag : FileSignature;
  return (
    <View style={styles.roleBadge}>
      <Icon color="#071524" size={7} strokeWidth={2.6} />
    </View>
  );
}

function PlayerEditModal({
  busy,
  editPlayer,
  onChange,
  onClose,
  onSave,
}: {
  busy: boolean;
  editPlayer: { displayName: string; jerseyNumber: string; player: SquadPlayer } | null;
  onChange: (value: { displayName: string; jerseyNumber: string; player: SquadPlayer } | null) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <Modal animationType="fade" transparent visible={Boolean(editPlayer)} onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.editModal}>
          <View style={styles.modalHeader}>
            <AppText style={styles.modalTitle}>Modifier le joueur</AppText>
            <Pressable accessibilityRole="button" accessibilityLabel="Fermer modification joueur" onPress={onClose}>
              <ChevronRight color="#EAF3FF" size={18} style={{ transform: [{ rotate: '90deg' }] }} />
            </Pressable>
          </View>
          {editPlayer && (
            <>
              <View style={styles.inputGroup}>
                <AppText style={styles.inputLabel}>Nom et prénom</AppText>
                <TextInput
                  value={editPlayer.displayName}
                  onChangeText={(displayName) => onChange({ ...editPlayer, displayName })}
                  placeholder="Nom du joueur"
                  placeholderTextColor="#6E8CA0"
                  style={styles.textInput}
                />
              </View>
              <View style={styles.inputGroup}>
                <AppText style={styles.inputLabel}>Numéro</AppText>
                <TextInput
                  value={editPlayer.jerseyNumber}
                  keyboardType="number-pad"
                  maxLength={2}
                  onChangeText={(jerseyNumber) => onChange({ ...editPlayer, jerseyNumber: jerseyNumber.replace(/\D/g, '') })}
                  placeholder="10"
                  placeholderTextColor="#6E8CA0"
                  style={styles.textInput}
                />
                <AppText style={styles.inputHint}>Si le numéro existe déjà, il sera permuté.</AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Enregistrer le joueur"
                disabled={busy}
                onPress={onSave}
                style={({ pressed }) => [styles.modalPrimaryAction, pressed && styles.pressed]}>
                <Pencil color="#071524" size={13} strokeWidth={2.5} />
                <AppText style={styles.modalPrimaryText}>{busy ? 'Enregistrement...' : 'Enregistrer'}</AppText>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

function PlayerRolesModal({
  busy,
  onAutoSelect,
  onClose,
  onSave,
  onSelect,
  playerById,
  players,
  roleSelections,
  visible,
}: {
  busy: boolean;
  onAutoSelect: () => void;
  onClose: () => void;
  onSave: () => void;
  onSelect: (key: keyof Omit<ClubPlayerRoles, 'clubId'>) => void;
  playerById: Map<string, SquadPlayer>;
  players: SquadPlayer[];
  roleSelections: Partial<Omit<ClubPlayerRoles, 'clubId'>>;
  visible: boolean;
}) {
  const [viewedPlayer, setViewedPlayer] = useState<SquadPlayer | null>(null);
  const rows: { key: keyof Omit<ClubPlayerRoles, 'clubId'>; label: string }[] = [
    { key: 'captainId', label: 'Capitaine' },
    { key: 'longFreeKickTakerId', label: 'Coup franc lointain' },
    { key: 'shortFreeKickTakerId', label: 'Coup franc proche' },
    { key: 'leftCornerTakerId', label: 'Corner gauche' },
    { key: 'rightCornerTakerId', label: 'Corner droit' },
    { key: 'penaltyTakerId', label: 'Penalty' },
  ];

  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.rolesModal}>
          <View style={styles.modalHeader}>
            <AppText style={styles.modalTitle}>Rôles des joueurs</AppText>
            <AppText style={styles.modalSubtitle}>{players.length} joueurs disponibles</AppText>
          </View>
          <View style={styles.roleRows}>
            {rows.map((row) => {
              const player = roleSelections[row.key] ? playerById.get(roleSelections[row.key] ?? '') : null;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Modifier ${row.label}`}
                  key={row.key}
                  onPress={() => onSelect(row.key)}
                  style={({ pressed }) => [styles.rolePickerRow, pressed && styles.pressed]}>
                  <AppText style={styles.rolePickerLabel}>{row.label}</AppText>
                  <AppText numberOfLines={1} style={styles.rolePickerValue}>
                    {player ? `N°${player.jerseyNumber ?? '-'} ${player.displayName}` : 'Non défini'}
                  </AppText>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Voir ${row.label}`}
                    disabled={!player}
                    onPress={() => player && setViewedPlayer(player)}
                    style={styles.roleViewButton}>
                    <Eye color={player ? '#8DEB2F' : '#6E8CA0'} size={12} strokeWidth={2.5} />
                  </Pressable>
                  <ChevronDown color="#C4D3E4" size={13} />
                </Pressable>
              );
            })}
          </View>
          <View style={styles.modalActionsRow}>
            <Pressable accessibilityRole="button" onPress={onAutoSelect} style={styles.modalSecondaryAction}>
              <AppText style={styles.modalSecondaryText}>Sélection automatique</AppText>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.modalSecondaryAction}>
              <AppText style={styles.modalSecondaryText}>Annuler</AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={onSave}
              style={({ pressed }) => [styles.modalPrimaryAction, styles.modalActionFlex, pressed && styles.pressed]}>
              <FileSignature color="#071524" size={13} strokeWidth={2.5} />
              <AppText style={styles.modalPrimaryText}>{busy ? 'Sauvegarde...' : 'Sauvegarder'}</AppText>
            </Pressable>
          </View>
          {viewedPlayer && (
            <View style={styles.roleInfoBox}>
              <AppText style={styles.roleInfoTitle}>
                N°{viewedPlayer.jerseyNumber ?? '-'} {viewedPlayer.displayName}
              </AppText>
              <AppText style={styles.roleInfoText}>
                {positionLabels[viewedPlayer.position]} • {viewedPlayer.age} ans • GEN {viewedPlayer.overall} • Moral {viewedPlayer.morale}% • Fatigue {viewedPlayer.fatigue}%
              </AppText>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

function matchesPositionFilter(player: SquadPlayer, filter: PositionFilter) {
  if (filter === 'ALL') {
    return true;
  }
  if (filter === 'DEF') {
    return roleLanes.find((lane) => lane.key === 'DEF')?.positions.includes(player.position) ?? false;
  }
  if (filter === 'MID') {
    return roleLanes.find((lane) => lane.key === 'MID')?.positions.includes(player.position) ?? false;
  }
  if (filter === 'ATT') {
    return roleLanes.find((lane) => lane.key === 'ATT')?.positions.includes(player.position) ?? false;
  }

  return player.position === filter;
}

function matchesStatusFilter(player: SquadPlayer, filter: StatusFilter) {
  return filter === 'ALL' || player.status === filter;
}

function groupPlayersByRole(players: SquadPlayer[]): Record<SquadRole, SquadPlayer[]> {
  const groups: Record<SquadRole, SquadPlayer[]> = {
    ATT: [],
    DEF: [],
    GK: [],
    MID: [],
  };

  players.forEach((player) => {
    groups[getRoleForPosition(player.position)].push(player);
  });

  return groups;
}

function sortPlayersForScreen(players: SquadPlayer[], sortMode: SortMode) {
  if (sortMode === 'OVERALL_DESC') {
    return players.slice().sort((left, right) => right.overall - left.overall);
  }
  if (sortMode === 'OVERALL_ASC') {
    return players.slice().sort((left, right) => left.overall - right.overall);
  }
  return players.slice().sort((left, right) => {
    const leftRole = roleLanes.findIndex((lane) => lane.positions.includes(left.position));
    const rightRole = roleLanes.findIndex((lane) => lane.positions.includes(right.position));
    if (leftRole !== rightRole) {
      return leftRole - rightRole;
    }
    return (left.jerseyNumber ?? 99) - (right.jerseyNumber ?? 99);
  });
}

function getRoleBadgesForPlayer(playerId: string, roles: ClubPlayerRoles | null): PlayerRoleKey[] {
  if (!roles) {
    return [];
  }
  const badges: PlayerRoleKey[] = [];
  if (roles.captainId === playerId) {
    badges.push('C');
  }
  if (roles.longFreeKickTakerId === playerId) {
    badges.push('CFL');
  }
  if (roles.shortFreeKickTakerId === playerId) {
    badges.push('CFP');
  }
  if (roles.leftCornerTakerId === playerId || roles.rightCornerTakerId === playerId) {
    badges.push('COR');
  }
  if (roles.penaltyTakerId === playerId) {
    badges.push('PEN');
  }
  return badges;
}

function bestBy(players: SquadPlayer[], score: (player: SquadPlayer) => number) {
  return players.slice().sort((left, right) => score(right) - score(left))[0]?.id ?? null;
}

function getRoleForPosition(position: SquadPlayerPosition): SquadRole {
  if (position === 'GK') {
    return 'GK';
  }
  if (roleLanes.find((lane) => lane.key === 'DEF')?.positions.includes(position)) {
    return 'DEF';
  }
  if (roleLanes.find((lane) => lane.key === 'MID')?.positions.includes(position)) {
    return 'MID';
  }
  return 'ATT';
}

function getSquadStats(players: SquadPlayer[]) {
  if (players.length === 0) {
    return {
      averageFatigue: 0,
      averageOverall: 0,
      averageMorale: 0,
    };
  }

  const totals = players.reduce(
    (acc, player) => ({
      fatigue: acc.fatigue + player.fatigue,
      morale: acc.morale + player.morale,
      overall: acc.overall + player.overall,
    }),
    { fatigue: 0, morale: 0, overall: 0 },
  );

  return {
    averageFatigue: Math.round(totals.fatigue / players.length),
    averageOverall: Math.round(totals.overall / players.length),
    averageMorale: Math.round(totals.morale / players.length),
  };
}

function buildAttributeGroups(player: SquadPlayer): AttributeGroup[] {
  const attributes = player.attributes;

  return [
    {
      icon: Target,
      title: 'Technique',
      lines: [
        { label: 'Technique', value: attributes.technique },
        { label: 'Dribbles', value: attributes.dribbling },
        { label: 'Passes', value: attributes.passing },
        { label: 'Finition', value: attributes.finishing },
        { label: 'Centres', value: attributes.crossing },
        { label: 'Coups francs', value: attributes.setPieces },
      ],
    },
    {
      icon: Zap,
      title: 'Physique',
      lines: [
        { label: 'Vitesse', value: attributes.pace },
        { label: 'Endurance', value: attributes.stamina },
        { label: 'Force', value: attributes.strength },
        { label: 'Agilité', value: attributes.agility },
        { label: 'Jeu de tête', value: attributes.heading },
      ],
    },
    {
      icon: Smile,
      title: 'Mental',
      lines: [
        { label: 'Vision', value: attributes.vision },
        { label: 'Décisions', value: attributes.decisions },
        { label: 'Activité', value: attributes.workRate },
        { label: 'Leadership', value: attributes.leadership },
        { label: 'Placement', value: attributes.positioning },
      ],
    },
    {
      icon: Shield,
      title: 'Gardien',
      lines: [
        { label: 'Tacles', value: attributes.tackling },
        { label: 'Réflexes', value: attributes.reflexes },
        { label: 'Prise de balle', value: attributes.handling },
      ],
    },
  ];
}

function nextFilter<T>(items: T[], current: T): T {
  const index = items.indexOf(current);
  return items[(index + 1) % items.length];
}

function positionFilterLabel(filter: PositionFilter) {
  if (filter === 'ALL') {
    return 'Tous';
  }
  if (filter === 'DEF') {
    return 'Déf.';
  }
  if (filter === 'MID') {
    return 'Mil.';
  }
  if (filter === 'ATT') {
    return 'Att.';
  }
  return positionLabels[filter];
}

function statusFilterLabel(filter: StatusFilter) {
  return filter === 'ALL' ? 'Tous' : statusLabels[filter];
}

function sortModeLabel(sortMode: SortMode) {
  if (sortMode === 'OVERALL_DESC') {
    return 'Note ↓';
  }
  if (sortMode === 'OVERALL_ASC') {
    return 'Note ↑';
  }
  return 'Défaut';
}

function nextPlayerForRole(players: SquadPlayer[], currentId: string | null) {
  if (players.length === 0) {
    return null;
  }
  const index = currentId ? players.findIndex((player) => player.id === currentId) : -1;
  return players[(index + 1) % players.length] ?? players[0] ?? null;
}

function splitName(displayName: string) {
  const parts = displayName.trim().split(/\s+/);
  if (parts.length <= 1) {
    return {
      first: '',
      last: displayName.toUpperCase(),
    };
  }

  return {
    first: parts.slice(0, -1).join(' '),
    last: parts[parts.length - 1].toUpperCase(),
  };
}

function getJerseyNumber(player: SquadPlayer, squadIndex: number) {
  if (player.jerseyNumber) {
    return player.jerseyNumber;
  }
  if (player.position === 'GK') {
    return squadIndex === 0 ? 1 : 16;
  }
  return ((squadIndex + 9) % 28) + 2;
}

function positionLongLabel(position: SquadPlayerPosition) {
  if (position === 'GK') {
    return 'Gardien';
  }
  if (isDefender(position)) {
    return 'Défenseur';
  }
  if (isMidfielder(position)) {
    return 'Milieu';
  }
  if (isWideAttacker(position)) {
    return 'Ailier';
  }
  return 'Attaquant';
}

function personalityLabel(value: string) {
  const labels: Record<string, string> = {
    AMBITIOUS: 'Ambitieux',
    LEADER: 'Leader',
    PROFESSIONAL: 'Professionnel',
    PROMISING: 'Prometteur',
    REBEL: 'Rebelle',
    SENSITIVE: 'Sensible',
    STAR: 'Star',
  };
  return labels[value] ?? value;
}

function isDefender(position: SquadPlayerPosition) {
  return ['RB', 'CB', 'LB', 'RWB', 'LWB'].includes(position);
}

function isMidfielder(position: SquadPlayerPosition) {
  return ['DM', 'CM', 'AM', 'RM', 'LM'].includes(position);
}

function isAttacker(position: SquadPlayerPosition) {
  return ['RW', 'LW', 'ST'].includes(position);
}

function isWideAttacker(position: SquadPlayerPosition) {
  return ['RW', 'LW', 'RM', 'LM', 'RWB', 'LWB'].includes(position);
}

function getMoraleColor(morale: number) {
  if (morale >= 80) {
    return '#8DEB2F';
  }
  if (morale >= 60) {
    return '#EAF3FF';
  }
  return '#FFB428';
}

function getFatigueColor(fatigue: number) {
  if (fatigue <= 24) {
    return '#8DEB2F';
  }
  if (fatigue <= 45) {
    return '#FFB428';
  }
  return '#FF515D';
}

function formatContractDate(value?: string) {
  if (!value) {
    return 'Non défini';
  }

  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value));
}

function formatMoney(value: number) {
  return `${Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DZD`;
}

function formatCompactMoney(value: number) {
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `${Number.isInteger(millions) ? millions.toFixed(0) : millions.toFixed(1).replace('.', ',')} M DZD`;
  }

  return formatMoney(value);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(value)));
}

const styles = StyleSheet.create({
  attributeCard: {
    backgroundColor: 'rgba(8,30,50,0.72)',
    borderColor: 'rgba(145,185,225,0.36)',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    gap: 7,
    minWidth: 112,
    padding: 9,
  },
  attributeCardCompact: {
    gap: 2,
    minWidth: 0,
    padding: 4,
  },
  attributeCardTitle: {
    color: '#EAF3FF',
    flex: 1,
    fontSize: 12,
    fontWeight: '900',
    lineHeight: 15,
  },
  attributeCardTitleCompact: {
    fontSize: 8,
    lineHeight: 10,
  },
  attributeFill: {
    backgroundColor: '#8DEB2F',
    borderRadius: 999,
    height: '100%',
  },
  attributeFillWarn: {
    backgroundColor: '#FFB428',
  },
  attributeGrid: {},
  attributeIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,235,47,0.12)',
    borderColor: 'rgba(141,235,47,0.55)',
    borderRadius: 999,
    borderWidth: 1,
    height: 25,
    justifyContent: 'center',
    width: 25,
  },
  attributeIconCompact: {
    height: 15,
    width: 15,
  },
  attributeLabel: {
    color: '#AEBAD0',
    flex: 1,
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 13,
  },
  attributeLabelCompact: {
    fontSize: 7,
    lineHeight: 9,
  },
  attributeLabelRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  attributeLine: {
    gap: 3,
  },
  attributeLineCompact: {
    gap: 1,
  },
  attributesSection: {
    gap: 4,
  },
  attributeTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
  },
  attributeTitleRowCompact: {
    gap: 3,
  },
  attributeTrack: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(145,185,225,0.32)',
    borderRadius: 999,
    height: 3,
    overflow: 'hidden',
    width: '72%',
  },
  attributeTrackCompact: {
    height: 2,
    width: '62%',
  },
  attributeValue: {
    color: '#8DEB2F',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 13,
  },
  attributeValueCompact: {
    fontSize: 7,
    lineHeight: 9,
  },
  attributeValueWarn: {
    color: '#FFB428',
  },
  attributesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  attributesGridCompact: {
    flexWrap: 'nowrap',
    gap: 4,
  },
  attributesHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  attributesMeta: {
    color: '#AEBAD0',
    fontSize: 8,
    fontWeight: '800',
    lineHeight: 10,
  },
  attributesTitle: {
    color: '#8DEB2F',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  availabilityPill: {
    alignItems: 'center',
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(141,235,47,0.1)',
    borderColor: 'rgba(141,235,47,0.5)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    minHeight: 30,
    paddingHorizontal: 10,
  },
  availabilityText: {
    fontSize: 12,
    fontWeight: '900',
    lineHeight: 15,
  },
  availabilityPillCompact: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,235,47,0.1)',
    borderColor: 'rgba(141,235,47,0.5)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    height: 18,
    paddingHorizontal: 6,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,9,18,0.46)',
  },
  background: {
    flex: 1,
  },
  centerState: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 180,
  },
  clubHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    flexShrink: 0,
  },
  clubHeaderCompact: {
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  clubIdentity: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  clubMeta: {
    color: '#C4D3E4',
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 13,
  },
  clubMetaCompact: {
    fontSize: 9,
    lineHeight: 11,
  },
  clubName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    lineHeight: 17,
  },
  clubNameCompact: {
    fontSize: 16,
    lineHeight: 19,
  },
  colMedium: {
    color: '#AEBAD0',
    fontSize: 6,
    fontWeight: '900',
    lineHeight: 9,
    textAlign: 'center',
    width: 24,
  },
  colNumber: {
    color: '#AEBAD0',
    fontSize: 6.5,
    fontWeight: '900',
    lineHeight: 9,
    textAlign: 'center',
    width: 13,
  },
  colPlayer: {
    color: '#AEBAD0',
    flex: 1,
    fontSize: 7,
    fontWeight: '900',
    lineHeight: 9,
    minWidth: 0,
  },
  colPlayerContent: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 1,
    minWidth: 0,
  },
  colOverall: {
    color: '#AEBAD0',
    fontSize: 6.5,
    fontWeight: '900',
    lineHeight: 9,
    textAlign: 'center',
    width: 30,
  },
  colSalary: {
    color: '#AEBAD0',
    fontSize: 6.5,
    fontWeight: '900',
    lineHeight: 9,
    textAlign: 'left',
    width: 64,
  },
  colRole: {
    color: '#AEBAD0',
    fontSize: 6.5,
    fontWeight: '900',
    lineHeight: 9,
    textAlign: 'center',
    width: 22,
  },
  colSmall: {
    color: '#AEBAD0',
    fontSize: 6.5,
    fontWeight: '900',
    lineHeight: 9,
    textAlign: 'center',
    width: 22,
  },
  colStatus: {
    color: '#AEBAD0',
    fontSize: 6.5,
    fontWeight: '900',
    lineHeight: 9,
    textAlign: 'right',
    width: 59,
  },
  content: {
    alignSelf: 'center',
    flex: 1,
    height: '100%',
    overflow: 'hidden',
    width: '100%',
  },
  contentCompact: {
    gap: 2,
    paddingTop: 2,
  },
  contractGrid: {
    borderColor: 'rgba(145,185,225,0.28)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    overflow: 'hidden',
  },
  contractGridCompact: {
    borderRadius: 7,
  },
  contractItem: {
    alignItems: 'center',
    borderColor: 'rgba(145,185,225,0.18)',
    borderRightWidth: 1,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 10,
    width: '50%',
  },
  contractItemCompact: {
    gap: 4,
    minHeight: 22,
    paddingHorizontal: 5,
  },
  contractLabel: {
    color: '#AEBAD0',
    flex: 1,
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 14,
  },
  contractLabelCompact: {
    fontSize: 7,
    lineHeight: 9,
  },
  contractValue: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    lineHeight: 14,
    textAlign: 'right',
  },
  contractValueCompact: {
    fontSize: 7,
    lineHeight: 9,
  },
  crest: {
    alignItems: 'center',
    backgroundColor: 'rgba(5,32,58,0.92)',
    borderColor: '#D7B46E',
    borderRadius: 8,
    borderWidth: 2,
    justifyContent: 'center',
  },
  crestCompact: {
    height: 42,
    width: 42,
  },
  crestBottom: {
    color: '#EAF3FF',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  crestTop: {
    color: '#FFFFFF',
    fontSize: 7,
    fontWeight: '900',
    lineHeight: 9,
    textTransform: 'uppercase',
  },
  detailMetric: {
    alignItems: 'center',
    borderBottomColor: 'rgba(145,185,225,0.2)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 8,
    minHeight: 33,
  },
  detailMetricLabel: {
    color: '#AEBAD0',
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 15,
  },
  detailMetricValue: {
    color: '#EAF3FF',
    fontSize: 12,
    fontWeight: '900',
    lineHeight: 15,
  },
  detailPanel: {
    flex: 0.5,
    minWidth: 0,
    padding: 5,
  },
  detailPanelCompact: {
    flex: 0.5,
    minWidth: 0,
    padding: 5,
  },
  detailScrollContent: {
    gap: 5,
  },
  detailScrollContentCompact: {
    gap: 4,
    paddingBottom: 0,
  },
  editModal: {
    backgroundColor: 'rgba(4,21,36,0.96)',
    borderColor: 'rgba(145,185,225,0.58)',
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
    padding: 14,
    width: 360,
  },
  errorText: {
    color: '#FFB4B4',
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 19,
    textAlign: 'center',
  },
  filterButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.78)',
    borderColor: 'rgba(145,185,225,0.5)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    height: 22,
    justifyContent: 'center',
    minWidth: 82,
    paddingHorizontal: 8,
  },
  filterButtonText: {
    color: '#EAF3FF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  filtersTopRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  footPill: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.72)',
    borderColor: 'rgba(145,185,225,0.36)',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    minHeight: 23,
    paddingHorizontal: 8,
  },
  footPillActive: {
    backgroundColor: 'rgba(141,235,47,0.12)',
    borderColor: '#8DEB2F',
  },
  footPillCompact: {
    gap: 3,
    minHeight: 17,
    paddingHorizontal: 5,
  },
  footPillText: {
    color: '#C4D3E4',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  footPillTextActive: {
    color: '#8DEB2F',
  },
  footPillTextCompact: {
    fontSize: 7,
    lineHeight: 9,
  },
  footPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    justifyContent: 'flex-end',
  },
  greenDot: {
    color: '#8DEB2F',
    fontWeight: '900',
  },
  logoArea: {
    alignItems: 'center',
    flexShrink: 0,
    justifyContent: 'center',
  },
  logoFootball: {
    color: '#FFFFFF',
    fontSize: 9,
    fontStyle: 'italic',
    fontWeight: '900',
    lineHeight: 12,
  },
  logoMain: {
    color: '#FFFFFF',
    fontSize: 18,
    fontStyle: 'italic',
    fontWeight: '900',
    lineHeight: 21,
    marginBottom: -4,
    textShadowColor: 'rgba(255,255,255,0.35)',
    textShadowRadius: 6,
  },
  logoTextBlock: {
    alignItems: 'center',
    marginTop: -12,
    transform: [{ translateX: 32 }],
  },
  logoYear: {
    color: '#8DEB2F',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
    marginTop: -4,
  },
  inputGroup: {
    gap: 5,
  },
  inputHint: {
    color: '#8DEB2F',
    fontSize: 8,
    fontWeight: '800',
    lineHeight: 10,
  },
  inputLabel: {
    color: '#C4D3E4',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  jersey: {
    alignItems: 'center',
    height: 112,
    justifyContent: 'center',
    width: 102,
  },
  jerseyCompact: {
    height: 56,
    width: 52,
  },
  jerseyNumber: {
    color: '#FFFFFF',
    fontSize: 31,
    fontWeight: '900',
    lineHeight: 35,
    textAlign: 'center',
  },
  jerseyNumberCompact: {
    fontSize: 16,
    lineHeight: 18,
  },
  jerseyPosition: {
    color: '#8DEB2F',
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 21,
    textAlign: 'center',
  },
  jerseyPositionCompact: {
    fontSize: 9,
    lineHeight: 11,
  },
  jerseyTextLayer: {
    alignItems: 'center',
    bottom: 25,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  jerseyTextLayerCompact: {
    bottom: 13,
  },
  mainFilterButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.78)',
    borderColor: 'rgba(145,185,225,0.5)',
    borderRadius: 8,
    borderWidth: 1,
    height: 22,
    justifyContent: 'center',
    minWidth: 76,
    paddingHorizontal: 8,
  },
  mainFilterButtonActive: {
    backgroundColor: '#67CA2B',
    borderColor: '#A6F16B',
  },
  mutedText: {
    color: '#DCE8F6',
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 19,
    textAlign: 'center',
  },
  compactDetailMetrics: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  compactMetricText: {
    color: '#DCE8F6',
    fontSize: 8.5,
    fontWeight: '900',
    lineHeight: 10,
  },
  modalActionFlex: {
    flex: 1,
  },
  modalActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    backgroundColor: 'rgba(0,7,14,0.72)',
    justifyContent: 'center',
  },
  modalHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalPrimaryAction: {
    alignItems: 'center',
    backgroundColor: '#8DEB2F',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 6,
    height: 30,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  modalPrimaryText: {
    color: '#071524',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  modalSecondaryAction: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.86)',
    borderColor: 'rgba(145,185,225,0.44)',
    borderRadius: 8,
    borderWidth: 1,
    height: 30,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  modalSecondaryText: {
    color: '#EAF3FF',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  modalSubtitle: {
    color: '#AEBAD0',
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 11,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    lineHeight: 16,
  },
  noResultState: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    minHeight: 160,
  },
  notificationDot: {
    backgroundColor: '#8DEB2F',
    borderColor: '#DDFBCB',
    borderRadius: 999,
    borderWidth: 1,
    height: 9,
    position: 'absolute',
    right: 8,
    top: 7,
    width: 9,
  },
  overallCell: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,235,47,0.16)',
    borderColor: 'rgba(141,235,47,0.58)',
    borderRadius: 7,
    borderWidth: 1,
    height: 22,
    justifyContent: 'center',
    width: 30,
  },
  overallCellText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    lineHeight: 14,
  },
  overviewButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.78)',
    borderColor: 'rgba(145,185,225,0.5)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
  },
  overviewButtonCompact: {
    gap: 6,
    minHeight: 38,
    minWidth: 156,
    paddingHorizontal: 9,
  },
  overviewText: {
    color: '#EAF3FF',
    flex: 1,
    fontSize: 11,
    fontWeight: '900',
    lineHeight: 14,
  },
  overviewTextCompact: {
    fontSize: 11,
    lineHeight: 14,
  },
  pageTitle: {
    color: '#F7FAFF',
    fontSize: 13,
    fontWeight: '900',
    lineHeight: 16,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowRadius: 8,
  },
  pageTitleCompact: {
    fontSize: 18,
    lineHeight: 21,
  },
  pageTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  pageTitleRowCompact: {
    minHeight: 22,
  },
  panel: {
    backgroundColor: 'rgba(4,21,36,0.84)',
    borderColor: 'rgba(145,185,225,0.56)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    padding: 5,
    shadowColor: '#081B2C',
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.44,
    shadowRadius: 16,
  },
  playerFirstName: {
    color: '#DCE8F6',
    fontSize: 10,
    fontWeight: '800',
    lineHeight: 12,
  },
  playerHero: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  playerHeroCompact: {
    alignItems: 'center',
    gap: 5,
  },
  playerIdentity: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  playerLastName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 18,
  },
  playerActionButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.72)',
    borderColor: 'rgba(145,185,225,0.34)',
    borderRadius: 6,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    height: 24,
    justifyContent: 'center',
    paddingHorizontal: 7,
  },
  playerActions: {
    gap: 4,
    width: 132,
  },
  playerActionText: {
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
  },
  playerName: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
    minWidth: 0,
  },
  playerPosition: {
    color: '#DCE8F6',
    fontSize: 6.5,
    fontWeight: '900',
    lineHeight: 9,
    textAlign: 'center',
  },
  playerRoleLine: {
    color: '#C4D3E4',
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 11,
  },
  profileLabel: {
    color: '#AEBAD0',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  profileLabelCompact: {
    fontSize: 7,
    lineHeight: 9,
  },
  profileLabelRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  profileRow: {
    alignItems: 'center',
    borderTopColor: 'rgba(145,185,225,0.16)',
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 30,
  },
  profileSection: {
    backgroundColor: 'rgba(8,30,50,0.44)',
    borderColor: 'rgba(145,185,225,0.24)',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 9,
  },
  profileValue: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
    textAlign: 'right',
  },
  profileValueCompact: {
    fontSize: 7,
    lineHeight: 9,
  },
  trendTag: {
    backgroundColor: 'rgba(141,235,47,0.12)',
    borderColor: 'rgba(141,235,47,0.34)',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  trendTagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  trendTagText: {
    color: '#DDFBCB',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  playerRow: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderBottomColor: 'rgba(145,185,225,0.16)',
    borderBottomWidth: 1,
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 2,
    minHeight: 18,
    paddingHorizontal: 4,
  },
  playerRowSelected: {
    backgroundColor: 'rgba(141,235,47,0.12)',
    borderColor: '#8DEB2F',
  },
  playersScroll: {
    flex: 1,
  },
  playersScrollContent: {
    paddingBottom: 4,
  },
  potentialValue: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    lineHeight: 17,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
  pressedSoft: {
    opacity: 0.72,
  },
  quickStatusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  ratingCaption: {
    color: '#AEBAD0',
    fontSize: 7,
    fontWeight: '800',
    lineHeight: 9,
  },
  ratingCircle: {
    alignItems: 'center',
    borderColor: '#8DEB2F',
    borderRadius: 999,
    borderWidth: 2,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  ratingLine: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingTop: 2,
  },
  ratingValue: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
    lineHeight: 19,
  },
  roleSection: {
    gap: 1,
  },
  roleCell: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 22,
  },
  roleTitle: {
    backgroundColor: 'rgba(145,185,225,0.1)',
    color: '#8DEB2F',
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  rolePickerLabel: {
    color: '#C4D3E4',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
    width: 130,
  },
  rolePickerRow: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.72)',
    borderColor: 'rgba(145,185,225,0.34)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    height: 28,
    paddingHorizontal: 9,
  },
  rolePickerValue: {
    color: '#8DEB2F',
    flex: 1,
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  roleBadge: {
    alignItems: 'center',
    backgroundColor: '#8DEB2F',
    borderRadius: 999,
    height: 9,
    justifyContent: 'center',
    width: 9,
  },
  roleInfoBox: {
    backgroundColor: 'rgba(141,235,47,0.08)',
    borderColor: 'rgba(141,235,47,0.35)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 3,
    padding: 8,
  },
  roleInfoText: {
    color: '#C4D3E4',
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 11,
  },
  roleInfoTitle: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    lineHeight: 13,
  },
  roleRows: {
    gap: 6,
  },
  roleViewButton: {
    alignItems: 'center',
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  rolesModal: {
    backgroundColor: 'rgba(4,21,36,0.96)',
    borderColor: 'rgba(145,185,225,0.58)',
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
    padding: 14,
    width: 470,
  },
  rosterPanel: {
    flex: 0.5,
    minWidth: 0,
  },
  rosterPanelCompact: {
    flex: 0.5,
    padding: 6,
  },
  roundButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,21,36,0.7)',
    borderColor: 'rgba(220,235,255,0.46)',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  rowMediumText: {
    fontSize: 6.5,
    fontWeight: '900',
    lineHeight: 9,
    textAlign: 'center',
    width: 24,
  },
  rowNumberText: {
    color: '#8DEB2F',
    fontSize: 7,
    fontWeight: '900',
    lineHeight: 9,
    textAlign: 'center',
    width: 13,
  },
  rowSmallText: {
    color: '#EAF3FF',
    fontSize: 7,
    fontWeight: '800',
    lineHeight: 9,
    textAlign: 'center',
    width: 22,
  },
  salaryText: {
    color: '#EAF3FF',
    fontSize: 6.5,
    fontWeight: '800',
    lineHeight: 9,
    textAlign: 'left',
    width: 64,
  },
  screen: {
    flex: 1,
    overflow: 'hidden',
  },
  sortButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.78)',
    borderColor: 'rgba(145,185,225,0.5)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    height: 22,
    justifyContent: 'center',
    minWidth: 82,
    paddingHorizontal: 8,
  },
  sortText: {
    color: '#EAF3FF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  statusBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,21,36,0.8)',
    borderRadius: 7,
    borderWidth: 1,
    height: 16,
    justifyContent: 'center',
    width: 59,
  },
  statusBadgeText: {
    fontSize: 6.5,
    fontWeight: '900',
    lineHeight: 8,
  },
  statusDot: {
    borderRadius: 999,
    height: 6,
    width: 6,
  },
  statusFilter: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.58)',
    borderColor: 'rgba(145,185,225,0.3)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    height: 18,
    justifyContent: 'center',
    minWidth: 82,
  },
  statusFilterActive: {
    backgroundColor: 'rgba(141,235,47,0.12)',
    borderColor: 'rgba(141,235,47,0.58)',
  },
  statusFilterText: {
    color: '#EAF3FF',
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
  },
  statusStack: {
    gap: 3,
    width: 178,
  },
  statusStackCompact: {
    display: 'none',
  },
  tableHeader: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.72)',
    borderColor: 'rgba(145,185,225,0.3)',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 2,
    minHeight: 16,
    paddingHorizontal: 4,
  },
  textInput: {
    backgroundColor: 'rgba(8,30,50,0.86)',
    borderColor: 'rgba(145,185,225,0.5)',
    borderRadius: 8,
    borderWidth: 1,
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    height: 32,
    paddingHorizontal: 10,
  },
  titleLine: {
    backgroundColor: '#8DEB2F',
    height: 1,
  },
  topControls: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'absolute',
    zIndex: 2,
  },
  workspace: {
    alignItems: 'stretch',
    flex: 1,
    flexDirection: 'row',
    minHeight: 0,
    overflow: 'hidden',
  },
  workspaceLandscape: {
    flexDirection: 'row',
  },
});
