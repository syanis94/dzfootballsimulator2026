import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  ChevronDown,
  CheckCircle2,
  Crown,
  Flag,
  Move,
  RotateCcw,
  Save,
  Sparkles,
  Shirt,
  Target,
  Users,
  X,
} from 'lucide-react-native';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type PanResponderGestureState,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import {
  getMyTactic,
  saveMyTactic,
  type SaveTacticPayload,
  type Tactic,
  type TacticFormation,
  type TacticInstruction,
  type TacticPlayer,
  type TacticPlayerPosition,
  type TacticSlot,
} from '@/features/tactics/api/tactics-api';
import { getMyPlayerRoles, type ClubPlayerRoles } from '@/features/squad/api/squad-api';
import { AppText } from '@/shared/components/app-text';
import { useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../../assets/backgroundnologo.png');

type LocalSlot = Omit<TacticSlot, 'player'> & {
  player: TacticPlayer | null;
};

type LocalTactic = Omit<Tactic, 'slots'> & {
  slots: LocalSlot[];
};

type PlayerDragSource =
  | {
      playerId: string;
      slotKey: string;
      type: 'slot';
    }
  | {
      playerId: string;
      type: 'bench';
    };

type PlayerFitTone = 'good' | 'warning' | 'danger';
type PlayerRoleKey = 'C' | 'CFL' | 'CFP' | 'COR' | 'PEN';
type TacticPlayerAttributes = NonNullable<TacticPlayer['attributes']>;
type TacticAttributeGroup = {
  lines: { label: string; value: number }[];
  title: string;
};

const formations: TacticFormation[] = [
  'FOUR_THREE_THREE',
  'FOUR_FOUR_TWO',
  'FOUR_TWO_THREE_ONE',
  'THREE_FIVE_TWO',
  'FIVE_THREE_TWO',
];

const formationLabels: Record<TacticFormation, string> = {
  FIVE_THREE_TWO: '5-3-2',
  FOUR_FOUR_TWO: '4-4-2',
  FOUR_THREE_THREE: '4-3-3',
  FOUR_TWO_THREE_ONE: '4-2-3-1',
  THREE_FIVE_TWO: '3-5-2',
};

const positionLabels: Record<TacticPlayerPosition, string> = {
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

const mentalityOptions = [
  ['DEFENSIVE', 'Prudente'],
  ['BALANCED', 'Équilibrée'],
  ['ATTACKING', 'Offensive'],
] as const;
const pressingOptions = [
  ['LOW', 'Bas'],
  ['MEDIUM', 'Moyen'],
  ['HIGH', 'Élevé'],
] as const;
const tempoOptions = [
  ['SLOW', 'Lent'],
  ['NORMAL', 'Normal'],
  ['FAST', 'Rapide'],
] as const;
const widthOptions = [
  ['NARROW', 'Étroit'],
  ['BALANCED', 'Normal'],
  ['WIDE', 'Large'],
] as const;
const passingOptions = [
  ['SHORT', 'Courtes'],
  ['MIXED', 'Variées'],
  ['DIRECT', 'Directes'],
] as const;

const individualOptions = {
  marking: [
    ['ZONAL', 'Zone'],
    ['NORMAL', 'Normal'],
    ['TIGHT', 'Serré'],
  ],
  passes: [
    ['SAFE', 'Sûres'],
    ['BALANCED', 'Risque modéré'],
    ['RISKY', 'Risquées'],
  ],
  pressing: [
    ['CONSERVE', 'Conserver'],
    ['NORMAL', 'Normal'],
    ['INTENSE', 'Intense'],
  ],
  runs: [
    ['NO', 'Non'],
    ['BALANCED', 'Parfois'],
    ['YES', 'Oui'],
  ],
  shooting: [
    ['RARE', 'Rares'],
    ['NORMAL', 'Normal'],
    ['FREQUENT', 'Fréquents'],
  ],
  support: [
    ['DEFEND', 'Défensif'],
    ['BALANCED', 'Équilibré'],
    ['ATTACK', 'Offensif'],
  ],
} as const;

const slotTemplates: Record<TacticFormation, Omit<LocalSlot, 'player' | 'playerId'>[]> = {
  FOUR_THREE_THREE: [
    slot('GK', 'GK', 50, 91, 1),
    slot('LB', 'LB', 16, 75, 2),
    slot('LCB', 'CB', 37, 75, 3),
    slot('RCB', 'CB', 63, 75, 4),
    slot('RB', 'RB', 84, 75, 5),
    slot('DM', 'DM', 50, 56, 6),
    slot('LCM', 'CM', 30, 48, 7),
    slot('RCM', 'CM', 70, 48, 8),
    slot('LW', 'LW', 25, 24, 9),
    slot('ST', 'ST', 50, 18, 10),
    slot('RW', 'RW', 75, 24, 11),
  ],
  FOUR_FOUR_TWO: [
    slot('GK', 'GK', 50, 91, 1),
    slot('LB', 'LB', 16, 75, 2),
    slot('LCB', 'CB', 38, 75, 3),
    slot('RCB', 'CB', 62, 75, 4),
    slot('RB', 'RB', 84, 75, 5),
    slot('LM', 'LM', 22, 48, 6),
    slot('LCM', 'CM', 42, 52, 7),
    slot('RCM', 'CM', 58, 52, 8),
    slot('RM', 'RM', 78, 48, 9),
    slot('LST', 'ST', 42, 22, 10),
    slot('RST', 'ST', 58, 22, 11),
  ],
  FOUR_TWO_THREE_ONE: [
    slot('GK', 'GK', 50, 91, 1),
    slot('LB', 'LB', 16, 75, 2),
    slot('LCB', 'CB', 38, 75, 3),
    slot('RCB', 'CB', 62, 75, 4),
    slot('RB', 'RB', 84, 75, 5),
    slot('LDM', 'DM', 40, 58, 6),
    slot('RDM', 'DM', 60, 58, 7),
    slot('LW', 'LW', 25, 36, 8),
    slot('AM', 'AM', 50, 34, 9),
    slot('RW', 'RW', 75, 36, 10),
    slot('ST', 'ST', 50, 18, 11),
  ],
  THREE_FIVE_TWO: [
    slot('GK', 'GK', 50, 95, 1),
    slot('LCB', 'CB', 29, 76, 2),
    slot('CB', 'CB', 50, 76, 3),
    slot('RCB', 'CB', 71, 76, 4),
    slot('LWB', 'LWB', 14, 55, 5),
    slot('LCM', 'CM', 35, 44, 6),
    slot('DM', 'DM', 50, 58, 7),
    slot('RCM', 'CM', 65, 44, 8),
    slot('RWB', 'RWB', 86, 55, 9),
    slot('LST', 'ST', 40, 23, 10),
    slot('RST', 'ST', 60, 23, 11),
  ],
  FIVE_THREE_TWO: [
    slot('GK', 'GK', 50, 95, 1),
    slot('LWB', 'LWB', 11, 62, 2),
    slot('LCB', 'CB', 29, 76, 3),
    slot('CB', 'CB', 50, 76, 4),
    slot('RCB', 'CB', 71, 76, 5),
    slot('RWB', 'RWB', 89, 62, 6),
    slot('LCM', 'CM', 32, 48, 7),
    slot('CM', 'CM', 50, 56, 8),
    slot('RCM', 'CM', 68, 48, 9),
    slot('LST', 'ST', 40, 22, 10),
    slot('RST', 'ST', 60, 22, 11),
  ],
};

export function getTacticFormationSlots(formation: TacticFormation) {
  return slotTemplates[formation];
}

export function TacticsScreen() {
  const scale = useGameScale();
  const queryClient = useQueryClient();
  const pitchRef = useRef<View>(null);
  const [localTactic, setLocalTactic] = useState<LocalTactic | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [instructionPlayerId, setInstructionPlayerId] = useState<string | null>(null);
  const [profilePlayerId, setProfilePlayerId] = useState<string | null>(null);
  const [formationEditorVisible, setFormationEditorVisible] = useState(false);
  const [saveLabel, setSaveLabel] = useState<string | null>(null);

  const { data, error, isLoading } = useQuery({
    queryKey: ['my-tactic'],
    queryFn: getMyTactic,
  });
  const { data: rolesData } = useQuery({
    queryKey: ['my-player-roles'],
    queryFn: getMyPlayerRoles,
  });
  const saveMutation = useMutation({
    mutationFn: saveMyTactic,
    onSuccess(response) {
      setLocalTactic(response.tactic);
      setSaveLabel('Tactique sauvegardée');
      queryClient.setQueryData(['my-tactic'], response);
    },
    onError() {
      setSaveLabel('Sauvegarde impossible');
    },
  });

  useEffect(() => {
    if (data?.tactic) {
      setLocalTactic(data.tactic);
      setSelectedPlayerId((current) => current ?? firstPlayerId(data.tactic));
    }
  }, [data?.tactic]);

  const instructionPlayer = useMemo(
    () => localTactic?.club.players.find((player) => player.id === instructionPlayerId) ?? null,
    [instructionPlayerId, localTactic?.club.players],
  );
  const profilePlayer = useMemo(
    () => localTactic?.club.players.find((player) => player.id === profilePlayerId) ?? null,
    [profilePlayerId, localTactic?.club.players],
  );
  const selectedInstruction =
    instructionPlayer && localTactic
      ? localTactic.instructions.find((instruction) => instruction.playerId === instructionPlayer.id) ??
        defaultInstruction(instructionPlayer.id)
      : null;
  const substitutes =
    localTactic?.club.players.filter(
      (player) => !localTactic.slots.some((slotItem) => slotItem.playerId === player.id),
    ) ?? [];

  const changeFormation = () => {
    if (!localTactic) {
      return;
    }
    const nextFormation = nextValue(formations, localTactic.formation);
    const orderedPlayers = localTactic.slots.map((slotItem) => slotItem.player).filter(Boolean);
    setLocalTactic({
      ...localTactic,
      formation: nextFormation,
      slots: slotTemplates[nextFormation].map((template, index) => ({
        ...template,
        player: orderedPlayers[index] ?? null,
        playerId: orderedPlayers[index]?.id ?? null,
      })),
    });
  };

  const applyBestLineup = () => {
    if (!localTactic) {
      return;
    }
    const used = new Set<string>();
    setLocalTactic({
      ...localTactic,
      slots: localTactic.slots.map((slotItem) => {
        const player = pickBestPlayerForSlot(localTactic.club.players, slotItem.position, used);
        if (player) {
          used.add(player.id);
        }
        return {
          ...slotItem,
          player,
          playerId: player?.id ?? null,
        };
      }),
    });
  };

  const updateCollective = <Key extends keyof LocalTactic['collective']>(
    key: Key,
    value: LocalTactic['collective'][Key],
  ) => {
    if (!localTactic) {
      return;
    }
    setLocalTactic({
      ...localTactic,
      collective: {
        ...localTactic.collective,
        [key]: value,
      },
    });
  };

  const updateInstruction = <Key extends keyof Omit<TacticInstruction, 'playerId'>>(
    key: Key,
    value: TacticInstruction[Key],
  ) => {
    if (!localTactic || !instructionPlayer) {
      return;
    }
    const current = selectedInstruction ?? defaultInstruction(instructionPlayer.id);
    const nextInstruction = { ...current, [key]: value };
    setLocalTactic({
      ...localTactic,
      instructions: [
        ...localTactic.instructions.filter((instruction) => instruction.playerId !== instructionPlayer.id),
        nextInstruction,
      ],
    });
  };

  const openPlayerInstructions = (playerId: string) => {
    setSelectedPlayerId(playerId);
    setInstructionPlayerId(playerId);
  };

  const openPlayerProfile = (playerId: string) => {
    setSelectedPlayerId(playerId);
    setProfilePlayerId(playerId);
  };

  const handlePlayerDrop = (source: PlayerDragSource, gesture: PanResponderGestureState) => {
    if (!localTactic || Math.abs(gesture.dx) + Math.abs(gesture.dy) < 8) {
      if (source.type === 'bench') {
        openPlayerProfile(source.playerId);
      } else {
        openPlayerInstructions(source.playerId);
      }
      return;
    }

    pitchRef.current?.measureInWindow((x, y, width, height) => {
      const relativeX = ((gesture.moveX - x) / width) * 100;
      const relativeY = ((gesture.moveY - y) / height) * 100;
      const target = findNearestSlot(localTactic.slots, relativeX, relativeY);
      if (!target) {
        return;
      }

      setLocalTactic(movePlayerToSlot(localTactic, source, target.slotKey));
      setSelectedPlayerId(source.playerId);
    });
  };

  const save = () => {
    if (!localTactic) {
      return;
    }
    setSaveLabel(null);
    const payload: SaveTacticPayload = {
      defensiveLine: localTactic.collective.defensiveLine,
      formation: localTactic.formation,
      instructions: localTactic.instructions,
      mentality: localTactic.collective.mentality,
      passingStyle: localTactic.collective.passingStyle,
      pressing: localTactic.collective.pressing,
      slots: localTactic.slots.map((slotItem) => ({
        playerId: slotItem.playerId,
        slotKey: slotItem.slotKey,
      })),
      tempo: localTactic.collective.tempo,
      width: localTactic.collective.width,
    };
    saveMutation.mutate(payload);
  };

  return (
    <ImageBackground resizeMode="cover" source={stadiumBackground} style={styles.background}>
      <View style={styles.backdrop} />
      <SafeAreaView edges={[]} style={styles.screen}>
        <TopControls />
        <View
          style={[
            styles.content,
            {
              gap: scale.s(4),
              paddingBottom: scale.s(46),
              paddingHorizontal: scale.sx(18),
              paddingTop: scale.sy(3),
            },
          ]}>
          <LogoTitle title="Tactique" />

          {isLoading ? (
            <HudPanel style={styles.centerState}>
              <ActivityIndicator color="#8DEB2F" />
              <AppText style={styles.mutedText}>Chargement de la tactique...</AppText>
            </HudPanel>
          ) : error || !localTactic ? (
            <HudPanel style={styles.centerState}>
              <AppText style={styles.errorText}>Impossible de charger la tactique.</AppText>
            </HudPanel>
          ) : (
            <>
              <HudPanel style={[styles.clubHeader, { height: scale.s(56) }]}>
                <View style={[styles.crest, { height: scale.s(42), width: scale.s(42) }]}>
                  <AppText style={styles.crestTop}>{localTactic.club.name.slice(0, 6)}</AppText>
                  <AppText style={styles.crestBottom}>FC</AppText>
                </View>
                <View style={styles.clubIdentity}>
                  <AppText numberOfLines={1} style={styles.clubName}>
                    {localTactic.club.name}
                  </AppText>
                  <AppText style={styles.clubMeta}>
                    {localTactic.club.players.length} joueurs <AppText style={styles.greenDot}>•</AppText>{' '}
                    {`GEN équipe ${localTactic.club.teamOverall || averagePlayerOverall(localTactic.club.players)}`}{' '}
                    <AppText style={styles.greenDot}>•</AppText>{' '}
                    {formationLabels[localTactic.formation]}
                  </AppText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Meilleure formation"
                  onPress={applyBestLineup}
                  style={({ pressed }) => [styles.headerAction, pressed && styles.pressed]}>
                  <Sparkles color="#8DEB2F" size={scale.s(16)} strokeWidth={2.5} />
                  <View>
                    <AppText style={styles.actionLabel}>Auto</AppText>
                    <AppText style={styles.actionValue}>Meilleure</AppText>
                  </View>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Modifier formation"
                  onPress={() => setFormationEditorVisible(true)}
                  style={({ pressed }) => [styles.headerAction, pressed && styles.pressed]}>
                  <Users color="#8DEB2F" size={scale.s(17)} strokeWidth={2.5} />
                  <View>
                    <AppText style={styles.actionLabel}>Modifier</AppText>
                    <AppText style={styles.actionValue}>{formationLabels[localTactic.formation]}</AppText>
                  </View>
                  <ChevronDown color="#C4D3E4" size={scale.s(14)} />
                </Pressable>
              </HudPanel>

              <View style={[styles.workspace, { gap: scale.s(5) }]}>
                <HudPanel style={styles.substitutesCard}>
                  <View style={styles.subsPanelInline}>
                    <View style={styles.sectionTitleRow}>
                      <Users color="#8DEB2F" size={scale.s(12)} />
                      <AppText style={styles.sectionTitle}>Remplaçants</AppText>
                    </View>
                    <ScrollView
                      nestedScrollEnabled
                      showsVerticalScrollIndicator={false}
                      style={styles.subsScroll}
                      contentContainerStyle={styles.subsScrollContent}>
                      {substitutes.map((player, index) => (
                        <DraggablePlayer
                          key={player.id}
                          accessibilityLabel={`Remplaçant ${player.displayName}`}
                          contentStyle={styles.subRowContent}
                          onDrop={handlePlayerDrop}
                          onTap={() => openPlayerProfile(player.id)}
                          source={{ playerId: player.id, type: 'bench' }}
                          style={styles.subRow}>
                          <View style={styles.subNumber}>
                            <AppText style={styles.subNumberText}>{player.jerseyNumber ?? 16 + index}</AppText>
                          </View>
                          <View style={styles.subTextBlock}>
                            <AppText adjustsFontSizeToFit minimumFontScale={0.76} numberOfLines={1} style={styles.subName}>
                              {player.displayName}
                            </AppText>
                            <AppText style={styles.subPosition}>{positionLabels[player.position]}</AppText>
                          </View>
                          <View style={styles.subActions}>
                            <View style={styles.subOverallBadge}>
                              <AppText style={styles.subOverallText}>{player.overall ?? '-'}</AppText>
                            </View>
                            <View style={styles.subMoveHandle}>
                              <Move color="#8DEB2F" size={scale.s(10)} strokeWidth={2.4} />
                            </View>
                          </View>
                        </DraggablePlayer>
                      ))}
                    </ScrollView>
                  </View>
                </HudPanel>

                <HudPanel style={styles.startersPanel}>
                  <View style={styles.sectionTitleRow}>
                    <Shirt color="#8DEB2F" size={scale.s(12)} />
                    <AppText style={styles.sectionTitle}>11 titulaires</AppText>
                  </View>
                  <ScrollView
                    nestedScrollEnabled
                    showsVerticalScrollIndicator={false}
                    style={styles.startersScroll}
                    contentContainerStyle={styles.startersScrollContent}>
                    {localTactic.slots
                      .slice()
                      .sort((left, right) => left.sortOrder - right.sortOrder)
                      .map((slotItem) => (
                        <Pressable
                          key={slotItem.slotKey}
                          accessibilityRole="button"
                          accessibilityLabel={
                            slotItem.player
                              ? `Titulaire ${slotItem.player.displayName}`
                              : `Emplacement libre ${slotItem.slotKey}`
                          }
                          onPress={() => slotItem.player && openPlayerInstructions(slotItem.player.id)}
                          style={({ pressed }) => [
                            styles.starterRow,
                            selectedPlayerId === slotItem.playerId && styles.starterRowSelected,
                            pressed && styles.pressed,
                          ]}>
                          <View style={styles.starterOrder}>
                            <AppText style={styles.starterOrderText}>{slotItem.sortOrder}</AppText>
                          </View>
                          <View style={styles.starterPositionBadge}>
                            <AppText style={styles.starterPositionText}>{positionLabels[slotItem.position]}</AppText>
                          </View>
                          <View style={styles.starterIdentity}>
                            <AppText numberOfLines={1} style={styles.starterName}>
                              {slotItem.player?.displayName ?? 'Libre'}
                            </AppText>
                            <AppText style={styles.starterMeta}>
                              {slotItem.player ? positionLongLabel(slotItem.player.position) : positionLongLabel(slotItem.position)}
                            </AppText>
                          </View>
                          <View style={styles.starterOverall}>
                            <AppText style={styles.starterOverallText}>{slotItem.player?.overall ?? '-'}</AppText>
                          </View>
                        </Pressable>
                      ))}
                  </ScrollView>
                  <HudPanel style={styles.savePanel}>
                    <View style={styles.savedState}>
                      <CheckCircle2 color={saveLabel === 'Sauvegarde impossible' ? '#FF515D' : '#8DEB2F'} size={scale.s(14)} />
                      <AppText style={styles.savedText}>{saveLabel ?? 'Prêt à sauvegarder'}</AppText>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => data?.tactic && setLocalTactic(data.tactic)}
                      style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                      <RotateCcw color="#EAF3FF" size={scale.s(13)} />
                      <AppText style={styles.secondaryText}>Réinitialiser</AppText>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Sauvegarder tactique"
                      onPress={save}
                      style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                      <Save color="#FFFFFF" size={scale.s(13)} />
                      <AppText style={styles.primaryText}>Sauvegarder</AppText>
                    </Pressable>
                  </HudPanel>
                </HudPanel>

                <HudPanel style={styles.collectivePanel}>
                  <View style={styles.sectionTitleRow}>
                    <Target color="#EAF3FF" size={scale.s(12)} />
                    <AppText style={styles.panelTitle}>Consignes collectives</AppText>
                  </View>
                  <OptionRow
                    label="Mentalité"
                    options={mentalityOptions}
                    value={localTactic.collective.mentality}
                    onChange={(value) => updateCollective('mentality', value)}
                  />
                  <OptionRow
                    label="Pressing"
                    options={pressingOptions}
                    value={localTactic.collective.pressing}
                    onChange={(value) => updateCollective('pressing', value)}
                  />
                  <OptionRow
                    label="Tempo"
                    options={tempoOptions}
                    value={localTactic.collective.tempo}
                    onChange={(value) => updateCollective('tempo', value)}
                  />
                  <OptionRow
                    label="Largeur"
                    options={widthOptions}
                    value={localTactic.collective.width}
                    onChange={(value) => updateCollective('width', value)}
                  />
                  <OptionRow
                    label="Ligne défensive"
                    options={pressingOptions}
                    value={localTactic.collective.defensiveLine}
                    onChange={(value) => updateCollective('defensiveLine', value)}
                  />
                  <OptionRow
                    label="Style de passes"
                    options={passingOptions}
                    value={localTactic.collective.passingStyle}
                    onChange={(value) => updateCollective('passingStyle', value)}
                  />
                </HudPanel>
              </View>

              <Modal
                animationType="fade"
                transparent
                visible={formationEditorVisible}
                onRequestClose={() => setFormationEditorVisible(false)}>
                <View style={styles.formationModalBackdrop}>
                  <View style={styles.formationEditor}>
                    <View style={styles.formationEditorHeader}>
                      <View style={styles.sectionTitleRow}>
                        <Users color="#8DEB2F" size={scale.s(15)} />
                        <View>
                          <AppText style={styles.modalTitle}>Modifier formation</AppText>
                          <AppText style={styles.modalSubtitle}>{formationLabels[localTactic.formation]}</AppText>
                        </View>
                      </View>
                      <View style={styles.formationEditorActions}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Changer formation"
                          onPress={changeFormation}
                          style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                          <Users color="#EAF3FF" size={scale.s(13)} />
                          <AppText style={styles.secondaryText}>Formation</AppText>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Meilleure formation"
                          onPress={applyBestLineup}
                          style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                          <Sparkles color="#EAF3FF" size={scale.s(13)} />
                          <AppText style={styles.secondaryText}>Auto</AppText>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Fermer modification formation"
                          onPress={() => setFormationEditorVisible(false)}
                          style={styles.closeButton}>
                          <X color="#EAF3FF" size={scale.s(14)} strokeWidth={2.5} />
                        </Pressable>
                      </View>
                    </View>
                    <View ref={pitchRef} testID="tactics-pitch" style={styles.pitch}>
                      <View style={styles.pitchHalfLine} />
                      <View style={styles.pitchCircle} />
                      <View style={styles.boxLeft} />
                      <View style={styles.boxRight} />
                      {localTactic.slots.map((slotItem) => (
                        <PlayerChip
                          key={slotItem.slotKey}
                          onDrop={handlePlayerDrop}
                          onPress={() => slotItem.player && openPlayerInstructions(slotItem.player.id)}
                          selected={slotItem.playerId === selectedPlayerId}
                          slot={slotItem}
                          roles={rolesData?.roles ?? null}
                        />
                      ))}
                    </View>
                  </View>
                </View>
              </Modal>

              <Modal
                animationType="fade"
                transparent
                visible={Boolean(instructionPlayer)}
                onRequestClose={() => setInstructionPlayerId(null)}>
                <View style={styles.modalBackdrop}>
                  <View style={styles.instructionModal}>
                    <View style={styles.modalHeader}>
                      <View style={styles.sectionTitleRow}>
                        <Shirt color="#8DEB2F" size={scale.s(14)} />
                        <View>
                          <AppText style={styles.modalTitle}>Consignes individuelles</AppText>
                          <AppText style={styles.modalSubtitle}>
                            {instructionPlayer
                              ? `${shortName(instructionPlayer.displayName)} - ${positionLabels[instructionPlayer.position]}`
                              : 'Aucun joueur'}
                          </AppText>
                        </View>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Fermer les consignes"
                        onPress={() => setInstructionPlayerId(null)}
                        style={styles.closeButton}>
                        <X color="#EAF3FF" size={scale.s(14)} strokeWidth={2.5} />
                      </Pressable>
                    </View>

                    {selectedInstruction && instructionPlayer && (
                      <View style={styles.modalOptions}>
                        {getInstructionRows(instructionPlayer.position).map((row) => (
                          <OptionRow
                            key={row.key}
                            label={row.label}
                            options={row.options}
                            value={selectedInstruction[row.key]}
                            onChange={(value) => updateInstruction(row.key, value)}
                          />
                        ))}
                      </View>
                    )}

                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setInstructionPlayerId(null)}
                      style={({ pressed }) => [styles.modalPrimaryButton, pressed && styles.pressed]}>
                      <CheckCircle2 color="#071524" size={scale.s(13)} />
                      <AppText style={styles.modalPrimaryText}>Valider</AppText>
                    </Pressable>
                  </View>
                </View>
              </Modal>

              <Modal
                animationType="fade"
                transparent
                visible={Boolean(profilePlayer)}
                onRequestClose={() => setProfilePlayerId(null)}>
                <View style={styles.modalBackdrop}>
                  <View style={styles.playerProfileModal}>
                    <View style={styles.modalHeader}>
                      <View style={styles.sectionTitleRow}>
                        <Shirt color="#8DEB2F" size={scale.s(14)} />
                        <View>
                          <AppText style={styles.modalTitle}>Fiche joueur</AppText>
                          <AppText style={styles.modalSubtitle}>
                            {profilePlayer
                              ? `${profilePlayer.jerseyNumber ?? '-'} ${profilePlayer.displayName}`
                              : 'Aucun joueur'}
                          </AppText>
                        </View>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Fermer fiche joueur"
                        onPress={() => setProfilePlayerId(null)}
                        style={styles.closeButton}>
                        <X color="#EAF3FF" size={scale.s(14)} strokeWidth={2.5} />
                      </Pressable>
                    </View>
                    {profilePlayer && (
                      <ScrollView
                        showsVerticalScrollIndicator={false}
                        style={styles.profileScroll}
                        contentContainerStyle={styles.profileModalBody}>
                        <PlayerProfileSheet player={profilePlayer} />
                        <AppText style={styles.profileHint}>
                          Glissez ce joueur vers un emplacement du terrain pour faire un remplacement.
                        </AppText>
                      </ScrollView>
                    )}
                  </View>
                </View>
              </Modal>
            </>
          )}
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

function TopControls() {
  const scale = useGameScale();
  return (
    <View style={[styles.topControls, { left: scale.sx(18), right: scale.sx(18), top: scale.sy(6) }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Retour effectif"
        onPress={() => router.push('/squad')}
        style={[styles.roundButton, { height: scale.s(30), width: scale.s(30) }]}>
        <ArrowLeft color="#EAF3FF" size={scale.s(16)} strokeWidth={2.5} />
      </Pressable>
      <Pressable style={[styles.roundButton, { height: scale.s(30), width: scale.s(30) }]}>
        <Bell color="#EAF3FF" size={scale.s(15)} strokeWidth={2.6} />
        <View style={[styles.notificationDot, { height: scale.s(7), width: scale.s(7) }]} />
      </Pressable>
    </View>
  );
}

function LogoTitle({ title }: { title: string }) {
  const scale = useGameScale();
  return (
    <View style={[styles.logoArea, { height: scale.s(42) }]}>
      <AppText style={styles.logoMain}>DZ</AppText>
      <View style={styles.logoTextBlock}>
        <AppText style={styles.logoFootball}>Football</AppText>
        <AppText style={styles.logoYear}>2026</AppText>
      </View>
      <View style={[styles.pageTitleRow, { gap: scale.s(8), marginTop: scale.s(-2) }]}>
        <View style={[styles.titleLine, { width: scale.s(28) }]} />
        <AppText style={styles.pageTitle}>{title}</AppText>
        <View style={[styles.titleLine, { width: scale.s(28) }]} />
      </View>
    </View>
  );
}

function HudPanel({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

function JerseyIcon({ size = 24, toneColor }: { size?: number; toneColor: string }) {
  return (
    <Svg height={size} viewBox="0 0 24 24" width={size}>
      <Defs>
        <LinearGradient id="jerseyNightFill" x1="4" x2="20" y1="3" y2="22">
          <Stop offset="0" stopColor="#1C3556" />
          <Stop offset="0.48" stopColor="#061A2E" />
          <Stop offset="1" stopColor="#020914" />
        </LinearGradient>
      </Defs>
      <Path
        d="M8.9 3.1 6.7 4.8 3.3 6.1 5.1 11l2-.8V21h9.8V10.2l2 .8 1.8-4.9-3.4-1.3-2.2-1.7c-.9.8-1.9 1.2-3.1 1.2s-2.2-.4-3.1-1.2Z"
        fill="url(#jerseyNightFill)"
        stroke={toneColor}
        strokeLinejoin="round"
        strokeWidth="1.25"
      />
      <Path
        d="M8.3 4.2c1.1 1 2.3 1.5 3.7 1.5s2.6-.5 3.7-1.5"
        fill="none"
        opacity="0.8"
        stroke="#C8DAF0"
        strokeLinecap="round"
        strokeWidth="0.65"
      />
    </Svg>
  );
}

function PlayerProfileSheet({ player }: { player: TacticPlayer }) {
  const attributeGroups = buildTacticAttributeGroups(player);
  const attributeAverage = averageNumbers(attributeGroups.flatMap((group) => group.lines.map((line) => line.value)));

  return (
    <>
      <View style={styles.profileHeroCard}>
        <View style={styles.profileJerseyFrame}>
          <JerseyIcon size={58} toneColor="#8DEB2F" />
          <AppText style={styles.profileJerseyNumber}>{player.jerseyNumber ?? '-'}</AppText>
        </View>
        <View style={styles.profileIdentityBlock}>
          <AppText numberOfLines={1} style={styles.profilePlayerName}>
            {player.displayName}
          </AppText>
          <AppText style={styles.profilePlayerMeta}>
            {positionLabels[player.position]} • {positionLongLabel(player.position)}
          </AppText>
          <View style={styles.profileRatingRow}>
            <View style={styles.profileRatingPill}>
              <AppText style={styles.profileRatingValue}>GEN {player.overall ?? '-'}</AppText>
            </View>
            <View style={styles.profilePotentialPill}>
              <AppText style={styles.profilePotentialValue}>POT {player.potential ?? '-'}</AppText>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.profileQuickGrid}>
        <ProfileMetric label="Âge" value={`${player.age ?? '-'} ans`} />
        <ProfileMetric label="Moral" value={`${player.morale ?? '-'}%`} />
        <ProfileMetric label="Fatigue" value={`${player.fatigue ?? '-'}%`} />
        <ProfileMetric label="Statut" value={statusLabel(player.status)} />
        <ProfileMetric label="Pied" value={preferredFootLabel(player.preferredFoot)} />
        <ProfileMetric label="Attitude" value={personalityLabel(player.personality)} />
      </View>

      <View style={styles.profileAttributesHeader}>
        <AppText style={styles.profileAttributesTitle}>ATTRIBUTS COMPLETS</AppText>
        <AppText style={styles.profileAttributesAverage}>Moy. {attributeAverage}</AppText>
      </View>
      <View style={styles.profileAttributeGrid}>
        {attributeGroups.map((group) => (
          <ProfileAttributeCard group={group} key={group.title} />
        ))}
      </View>
    </>
  );
}

function ProfileMetric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.profileMetric}>
      <AppText style={styles.profileMetricLabel}>{label}</AppText>
      <AppText numberOfLines={1} style={styles.profileMetricValue}>{value}</AppText>
    </View>
  );
}

function ProfileAttributeCard({ group }: { group: TacticAttributeGroup }) {
  return (
    <View style={styles.profileAttributeCard}>
      <AppText style={styles.profileAttributeCardTitle}>{group.title}</AppText>
      {group.lines.map((line) => (
        <View key={line.label} style={styles.profileAttributeLine}>
          <View style={styles.profileAttributeLabelRow}>
            <AppText style={styles.profileAttributeLabel}>{line.label}</AppText>
            <AppText style={styles.profileAttributeValue}>{line.value}</AppText>
          </View>
          <View style={styles.profileAttributeTrack}>
            <View style={[styles.profileAttributeFill, { width: `${clamp(line.value, 0, 100)}%` }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

function OptionRow<Value extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: Value) => void;
  options: readonly (readonly [Value, string])[];
  value: Value;
}) {
  const current = options.find(([optionValue]) => optionValue === value) ?? options[0];
  return (
    <View style={styles.optionRow}>
      <AppText style={styles.optionLabel}>{label}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Modifier ${label}`}
        onPress={() => onChange(nextValue(options.map(([optionValue]) => optionValue), value))}
        style={({ pressed }) => [styles.selectButton, pressed && styles.pressed]}>
        <AppText style={styles.selectText}>{current?.[1]}</AppText>
        <ChevronDown color="#C4D3E4" size={12} />
      </Pressable>
    </View>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoLine}>
      <AppText style={styles.infoLabel}>{label}</AppText>
      <AppText style={styles.infoValue}>{value}</AppText>
    </View>
  );
}

function DraggablePlayer({
  accessibilityLabel,
  children,
  contentStyle,
  onDrop,
  onTap,
  source,
  style,
}: {
  accessibilityLabel: string;
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  onDrop: (source: PlayerDragSource, gesture: PanResponderGestureState) => void;
  onTap: () => void;
  source: PlayerDragSource;
  style: StyleProp<ViewStyle>;
}) {
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) => {
          const horizontalDrag = Math.abs(gesture.dx) > 6 && Math.abs(gesture.dx) > Math.abs(gesture.dy);
          const slotDrag = source.type === 'slot' && Math.abs(gesture.dx) + Math.abs(gesture.dy) > 5;
          return horizontalDrag || slotDrag;
        },
        onMoveShouldSetPanResponderCapture: (_event, gesture) => {
          if (source.type === 'bench') {
            return Math.abs(gesture.dx) > 8 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2;
          }
          return Math.abs(gesture.dx) + Math.abs(gesture.dy) > 5;
        },
        onPanResponderRelease: (_event, gesture) => {
          if (Math.abs(gesture.dx) + Math.abs(gesture.dy) < 8) {
            onTap();
            return;
          }
          onDrop(source, gesture);
        },
        onPanResponderTerminationRequest: () => false,
        onStartShouldSetPanResponder: () => false,
      }),
    [onDrop, onTap, source],
  );

  return (
    <View
      {...panResponder.panHandlers}
      style={style}>
      <Pressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        onPress={onTap}
        style={({ pressed }) => [styles.draggablePressable, contentStyle, pressed && styles.pressed]}>
      {children}
      </Pressable>
    </View>
  );
}

function PlayerChip({
  onDrop,
  onPress,
  roles,
  selected,
  slot,
}: {
  onDrop: (source: PlayerDragSource, gesture: PanResponderGestureState) => void;
  onPress: () => void;
  roles: ClubPlayerRoles | null;
  selected: boolean;
  slot: LocalSlot;
}) {
  const fitTone = slot.player ? getPlayerFitTone(slot.player.position, slot.position) : 'good';
  const toneColor = fitTone === 'danger' ? '#FF515D' : fitTone === 'warning' ? '#FFB428' : '#8DEB2F';
  const playerRoles = slot.player ? getRoleBadgesForPlayer(slot.player.id, roles) : [];
  const source = slot.playerId
    ? ({
        playerId: slot.playerId,
        slotKey: slot.slotKey,
        type: 'slot',
      } satisfies PlayerDragSource)
    : null;

  const chipContent = (
    <View style={styles.chipTopEleven}>
      <View style={[styles.shirtIcon, { borderColor: toneColor }]}>
        <JerseyIcon size={32} toneColor={toneColor} />
        <AppText style={styles.playerNumber}>
          {slot.player?.jerseyNumber ?? slot.sortOrder}
        </AppText>
        {playerRoles.length > 0 && (
          <View testID={`role-badges-${slot.playerId}`} style={styles.chipRoleRow}>
            {playerRoles.slice(0, 2).map((role) => (
              <RoleBadge key={role} role={role} />
            ))}
          </View>
        )}
      </View>
      <View style={[styles.chipNamePlate, { borderColor: toneColor }]}>
        <AppText
          adjustsFontSizeToFit
          minimumFontScale={0.62}
          numberOfLines={1}
          style={[styles.chipName, fitTone === 'danger' && styles.chipNameDanger]}>
          {slot.player ? `${slot.player.overall ?? '-'} ${shortName(slot.player.displayName)}` : 'Libre'}
        </AppText>
      </View>
      <View style={[styles.chipPositionTag, { backgroundColor: toneColor }]}>
        <AppText style={styles.chipPosition}>{positionLabels[slot.position]}</AppText>
      </View>
    </View>
  );
  const chipStyle: StyleProp<ViewStyle> = [
    styles.playerChip,
    {
      left: `${100 - slot.y}%` as `${number}%`,
      top: `${slot.x}%` as `${number}%`,
    },
    selected && styles.playerChipSelected,
    playerRoles.length > 0 && styles.playerChipWithRoles,
    fitTone === 'warning' && styles.playerChipWarning,
    fitTone === 'danger' && styles.playerChipDanger,
  ];

  if (!source) {
    return <View style={chipStyle}>{chipContent}</View>;
  }

  return (
    <DraggablePlayer
      accessibilityLabel={slot.player ? `Joueur ${slot.player.displayName}` : `Emplacement ${slot.slotKey}`}
      onDrop={(dragSource, gesture) => onDrop(dragSource, gesture)}
      onTap={onPress}
      source={source}
      contentStyle={styles.playerChipInner}
      style={chipStyle}>
      {chipContent}
    </DraggablePlayer>
  );
}

function RoleBadge({ role }: { role: PlayerRoleKey }) {
  const Icon = role === 'C' ? Crown : role === 'PEN' ? Target : role === 'COR' ? Flag : Sparkles;
  return (
    <View style={styles.roleBadge}>
      <Icon color="#071524" size={6} strokeWidth={2.6} />
    </View>
  );
}

function slot(
  slotKey: string,
  position: TacticPlayerPosition,
  x: number,
  y: number,
  sortOrder: number,
) {
  return { position, slotKey, sortOrder, x, y };
}

function firstPlayerId(tactic: Tactic) {
  return tactic.slots.find((slotItem) => slotItem.playerId)?.playerId ?? tactic.club.players[0]?.id ?? null;
}

function defaultInstruction(playerId: string): TacticInstruction {
  return {
    marking: 'NORMAL',
    passes: 'BALANCED',
    playerId,
    pressing: 'NORMAL',
    runs: 'BALANCED',
    shooting: 'NORMAL',
    support: 'BALANCED',
  };
}

function getInstructionRows(position: TacticPlayerPosition) {
  if (position === 'GK') {
    return [
      { key: 'pressing', label: 'Relance sous pression', options: individualOptions.pressing },
      { key: 'passes', label: 'Relance', options: individualOptions.passes },
      { key: 'support', label: 'Sorties', options: individualOptions.support },
    ] as const;
  }
  if (['CB', 'RB', 'LB', 'RWB', 'LWB'].includes(position)) {
    return [
      { key: 'marking', label: 'Marquage', options: individualOptions.marking },
      { key: 'pressing', label: 'Pressing défensif', options: individualOptions.pressing },
      { key: 'runs', label: ['RWB', 'LWB', 'RB', 'LB'].includes(position) ? 'Montées couloir' : 'Couverture', options: individualOptions.runs },
      { key: 'passes', label: 'Relance', options: individualOptions.passes },
      { key: 'support', label: 'Couverture', options: individualOptions.support },
    ] as const;
  }
  if (['DM', 'CM', 'AM', 'RM', 'LM'].includes(position)) {
    return [
      { key: 'marking', label: position === 'DM' ? 'Protection défense' : 'Marquage', options: individualOptions.marking },
      { key: 'pressing', label: 'Pressing', options: individualOptions.pressing },
      { key: 'runs', label: position === 'AM' ? 'Décrochages offensifs' : 'Projections', options: individualOptions.runs },
      { key: 'passes', label: position === 'AM' ? 'Dernière passe' : 'Orientation du jeu', options: individualOptions.passes },
      { key: 'shooting', label: 'Tirs de loin', options: individualOptions.shooting },
      { key: 'support', label: position === 'DM' ? 'Équilibre' : 'Soutien', options: individualOptions.support },
    ] as const;
  }
  return [
    { key: 'pressing', label: 'Pressing avant', options: individualOptions.pressing },
    { key: 'runs', label: position === 'ST' ? 'Appels profondeur' : 'Appels côté', options: individualOptions.runs },
    { key: 'passes', label: position === 'ST' ? 'Jeu dos au but' : 'Centres / passes', options: individualOptions.passes },
    { key: 'shooting', label: position === 'ST' ? 'Finition' : 'Tirs / centres', options: individualOptions.shooting },
    { key: 'support', label: position === 'ST' ? 'Point d’appui' : 'Soutien offensif', options: individualOptions.support },
  ] as const;
}

function getPlayerFitTone(
  playerPosition: TacticPlayerPosition,
  slotPosition: TacticPlayerPosition,
): PlayerFitTone {
  if (playerPosition === slotPosition) {
    return 'good';
  }
  return getPositionZone(playerPosition) === getPositionZone(slotPosition) ? 'warning' : 'danger';
}

function getPositionZone(position: TacticPlayerPosition) {
  if (position === 'GK') {
    return 'GK';
  }
  if (['RB', 'CB', 'LB', 'RWB', 'LWB'].includes(position)) {
    return 'DEF';
  }
  if (['DM', 'CM', 'AM', 'RM', 'LM'].includes(position)) {
    return 'MID';
  }
  return 'ATT';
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

function pickBestPlayerForSlot(
  players: TacticPlayer[],
  slotPosition: TacticPlayerPosition,
  used: Set<string>,
) {
  return players
    .filter((player) => !used.has(player.id))
    .map((player) => ({
      player,
      score: getSlotScore(player, slotPosition),
    }))
    .sort((left, right) => right.score - left.score)[0]?.player ?? null;
}

function getSlotScore(player: TacticPlayer, slotPosition: TacticPlayerPosition) {
  const fit = getPlayerFitTone(player.position, slotPosition);
  const fitBonus = fit === 'good' ? 35 : fit === 'warning' ? 16 : 0;
  return (player.overall ?? 50) + fitBonus + Math.round(((player.potential ?? 50) - 50) / 8);
}

function averagePlayerOverall(players: TacticPlayer[]) {
  const overalls = players
    .map((player) => player.overall)
    .filter((overall): overall is number => typeof overall === 'number');

  if (overalls.length === 0) {
    return 0;
  }

  return Math.round(overalls.reduce((total, overall) => total + overall, 0) / overalls.length);
}

function buildTacticAttributeGroups(player: TacticPlayer): TacticAttributeGroup[] {
  const attributes = getTacticPlayerAttributes(player);

  return [
    {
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
      title: 'Défense / GB',
      lines: [
        { label: 'Tacles', value: attributes.tackling },
        { label: 'Réflexes', value: attributes.reflexes },
        { label: 'Prise de balle', value: attributes.handling },
      ],
    },
  ];
}

function getTacticPlayerAttributes(player: TacticPlayer): TacticPlayerAttributes {
  if (player.attributes) {
    return player.attributes;
  }

  const fallback = player.overall ?? 50;
  return {
    agility: fallback,
    crossing: fallback,
    decisions: fallback,
    dribbling: fallback,
    finishing: fallback,
    handling: fallback,
    heading: fallback,
    leadership: fallback,
    pace: fallback,
    passing: fallback,
    positioning: fallback,
    reflexes: fallback,
    setPieces: fallback,
    stamina: fallback,
    strength: fallback,
    tackling: fallback,
    technique: fallback,
    vision: fallback,
    workRate: fallback,
  };
}

function averageNumbers(values: number[]) {
  if (values.length === 0) {
    return 0;
  }
  return Math.round(values.reduce((total, value) => total + value, 0) / values.length);
}

function personalityLabel(value?: string) {
  const labels: Record<string, string> = {
    AMBITIOUS: 'Ambitieux',
    LEADER: 'Leader',
    PROFESSIONAL: 'Professionnel',
    PROMISING: 'Prometteur',
    REBEL: 'Rebelle',
    SENSITIVE: 'Sensible',
    STAR: 'Star',
  };
  return value ? labels[value] ?? value : 'Non défini';
}

function statusLabel(value?: string) {
  const labels: Record<string, string> = {
    AVAILABLE: 'Disponible',
    INJURED: 'Blessé',
    RESERVE: 'Réserve',
    SUSPENDED: 'Suspendu',
    TIRED: 'Fatigué',
  };
  return value ? labels[value] ?? value : 'Non défini';
}

function preferredFootLabel(value?: string) {
  const labels: Record<string, string> = {
    BOTH: 'Deux pieds',
    LEFT: 'Gauche',
    RIGHT: 'Droit',
  };
  return value ? labels[value] ?? value : 'Non défini';
}

function positionLongLabel(position: TacticPlayerPosition) {
  const labels: Record<TacticPlayerPosition, string> = {
    AM: 'Meneur offensif',
    CB: 'Défenseur central',
    CM: 'Milieu relayeur',
    DM: 'Milieu défensif',
    GK: 'Gardien',
    LB: 'Latéral gauche',
    LM: 'Milieu gauche',
    LW: 'Ailier gauche',
    LWB: 'Piston gauche',
    RB: 'Latéral droit',
    RM: 'Milieu droit',
    RW: 'Ailier droit',
    RWB: 'Piston droit',
    ST: 'Avant-centre',
  };
  return labels[position];
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function movePlayerToSlot(
  tactic: LocalTactic,
  source: PlayerDragSource,
  targetSlotKey: string,
): LocalTactic {
  if (!source.playerId) {
    return tactic;
  }

  const movingPlayer = tactic.club.players.find((player) => player.id === source.playerId);
  const targetSlot = tactic.slots.find((slotItem) => slotItem.slotKey === targetSlotKey);
  if (!movingPlayer || !targetSlot) {
    return tactic;
  }

  const sourceSlot =
    source.type === 'slot'
      ? tactic.slots.find((slotItem) => slotItem.slotKey === source.slotKey)
      : null;
  if (sourceSlot?.slotKey === targetSlotKey) {
    return tactic;
  }

  const displacedPlayer = targetSlot.player;

  return {
    ...tactic,
    slots: tactic.slots.map((slotItem) => {
      if (slotItem.slotKey === targetSlotKey) {
        return {
          ...slotItem,
          player: movingPlayer,
          playerId: movingPlayer.id,
        };
      }

      if (sourceSlot && slotItem.slotKey === sourceSlot.slotKey) {
        return {
          ...slotItem,
          player: displacedPlayer,
          playerId: displacedPlayer?.id ?? null,
        };
      }

      if (source.type === 'bench' && slotItem.playerId === movingPlayer.id) {
        return {
          ...slotItem,
          player: null,
          playerId: null,
        };
      }

      return slotItem;
    }),
  };
}

function findNearestSlot(slots: LocalSlot[], x: number, y: number) {
  if (x < -20 || x > 120 || y < -20 || y > 120) {
    return null;
  }

  const [nearest] = slots
    .map((slotItem) => ({
      distance: Math.hypot(100 - slotItem.y - x, slotItem.x - y),
      slot: slotItem,
    }))
    .sort((left, right) => left.distance - right.distance);

  return nearest?.slot ?? null;
}

function nextValue<Value extends string>(values: readonly Value[], current: Value) {
  const index = values.indexOf(current);
  return values[(index + 1) % values.length] ?? values[0] ?? current;
}

function shortName(name: string) {
  return name.replace(/^([A-ZÀ-Ÿ])\.\s*/, '').split(' ').slice(-1).join(' ');
}

const styles = StyleSheet.create({
  actionLabel: {
    color: '#C4D3E4',
    fontSize: 8,
    fontWeight: '800',
    lineHeight: 10,
  },
  actionValue: {
    color: '#8DEB2F',
    fontSize: 14,
    fontWeight: '900',
    lineHeight: 16,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,9,18,0.42)',
  },
  background: {
    flex: 1,
  },
  boxLeft: {
    borderColor: 'rgba(206,255,154,0.76)',
    borderWidth: 1,
    borderLeftWidth: 0,
    height: '48%',
    left: 0,
    position: 'absolute',
    top: '26%',
    width: '13%',
  },
  boxRight: {
    borderColor: 'rgba(206,255,154,0.76)',
    borderRightWidth: 0,
    borderWidth: 1,
    height: '48%',
    position: 'absolute',
    right: 0,
    top: '26%',
    width: '13%',
  },
  centerState: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  chipName: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
    maxWidth: 76,
    minWidth: 0,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowRadius: 2,
  },
  chipNameDanger: {
    color: '#FFD1D1',
  },
  chipPosition: {
    color: '#071524',
    fontSize: 6,
    fontWeight: '900',
    lineHeight: 8,
    textAlign: 'center',
  },
  chipCompactBody: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,21,36,0.82)',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 2,
    height: 27,
    justifyContent: 'center',
    paddingHorizontal: 2,
    shadowColor: '#8DEB2F',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.32,
    shadowRadius: 5,
    width: 86,
  },
  chipNamePlate: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.86)',
    borderRadius: 4,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: -3,
    minHeight: 15,
    paddingHorizontal: 5,
    width: 82,
  },
  chipPositionTag: {
    alignItems: 'center',
    borderRadius: 3,
    justifyContent: 'center',
    marginTop: 1,
    minHeight: 11,
    minWidth: 24,
    paddingHorizontal: 4,
  },
  chipTopEleven: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 58,
    overflow: 'visible',
    width: 86,
  },
  chipInfoStack: {
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  chipMetaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 2,
    justifyContent: 'center',
    minHeight: 10,
    minWidth: 0,
  },
  chipOverallBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,235,47,0.15)',
    borderRadius: 999,
    borderWidth: 1,
    height: 12,
    justifyContent: 'center',
    width: 12,
  },
  chipOverallText: {
    color: '#DDFBCB',
    fontSize: 6,
    fontWeight: '900',
    lineHeight: 8,
  },
  chipRoleRow: {
    flexDirection: 'row',
    gap: 1,
    position: 'absolute',
    right: -4,
    top: 15,
    zIndex: 30,
  },
  collectiveModal: {
    backgroundColor: 'rgba(4,21,36,0.96)',
    borderColor: 'rgba(141,235,47,0.5)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 9,
    maxWidth: 430,
    padding: 10,
    width: '46%',
  },
  clubHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 8,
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
  clubName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 18,
  },
  collectivePanel: {
    flex: 0.3,
    gap: 3,
    justifyContent: 'space-between',
    minWidth: 0,
  },
  content: {
    alignSelf: 'center',
    flex: 1,
    height: '100%',
    overflow: 'hidden',
    width: '100%',
  },
  crest: {
    alignItems: 'center',
    backgroundColor: 'rgba(5,32,58,0.92)',
    borderColor: '#D7B46E',
    borderRadius: 8,
    borderWidth: 2,
    justifyContent: 'center',
  },
  crestBottom: {
    color: '#EAF3FF',
    fontSize: 12,
    fontWeight: '900',
    lineHeight: 14,
  },
  crestTop: {
    color: '#FFFFFF',
    fontSize: 7,
    fontWeight: '900',
    lineHeight: 9,
    textTransform: 'uppercase',
  },
  errorText: {
    color: '#FFB4B4',
    fontSize: 12,
    fontWeight: '900',
  },
  formationEditor: {
    backgroundColor: 'rgba(4,21,36,0.98)',
    borderColor: 'rgba(141,235,47,0.45)',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    gap: 8,
    margin: 12,
    padding: 8,
  },
  formationEditorActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  formationEditorHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 34,
  },
  formationModalBackdrop: {
    backgroundColor: 'rgba(0,5,13,0.88)',
    flex: 1,
  },
  draggablePressable: {
    alignItems: 'center',
    flex: 1,
    width: '100%',
  },
  greenDot: {
    color: '#8DEB2F',
    fontWeight: '900',
  },
  infoLabel: {
    color: '#AFC7D8',
    fontSize: 10,
    fontWeight: '800',
    lineHeight: 12,
  },
  infoLine: {
    alignItems: 'center',
    borderBottomColor: 'rgba(145,185,225,0.18)',
    borderBottomWidth: 1,
    flexDirection: 'row',
    minHeight: 24,
  },
  infoValue: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
    textAlign: 'right',
  },
  headerAction: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.78)',
    borderColor: 'rgba(145,185,225,0.5)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    height: 38,
    minWidth: 126,
    paddingHorizontal: 8,
  },
  closeButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.78)',
    borderColor: 'rgba(145,185,225,0.46)',
    borderRadius: 999,
    borderWidth: 1,
    height: 26,
    justifyContent: 'center',
    width: 26,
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
  mutedText: {
    color: '#DCE8F6',
    fontSize: 12,
    fontWeight: '800',
  },
  modalBackdrop: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,5,13,0.55)',
    flex: 1,
    justifyContent: 'center',
  },
  modalHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalOptions: {
    gap: 5,
  },
  modalPrimaryButton: {
    alignItems: 'center',
    alignSelf: 'flex-end',
    backgroundColor: '#8DEB2F',
    borderColor: '#C7FF8C',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    height: 27,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  modalPrimaryText: {
    color: '#071524',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  modalSubtitle: {
    color: '#8DEB2F',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    lineHeight: 15,
  },
  notificationDot: {
    backgroundColor: '#8DEB2F',
    borderColor: '#DDFBCB',
    borderRadius: 999,
    borderWidth: 1,
    position: 'absolute',
    right: 8,
    top: 7,
  },
  optionLabel: {
    color: '#EAF3FF',
    flex: 1,
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 11,
  },
  optionRow: {
    alignItems: 'center',
    borderTopColor: 'rgba(145,185,225,0.16)',
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 5,
    minHeight: 20,
  },
  pageTitle: {
    color: '#F7FAFF',
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 18,
    textAlign: 'center',
  },
  pageTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  panel: {
    backgroundColor: 'rgba(4,21,36,0.84)',
    borderColor: 'rgba(145,185,225,0.56)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    padding: 5,
  },
  panelTitle: {
    color: '#F7FAFF',
    fontSize: 11,
    fontWeight: '900',
    lineHeight: 13,
  },
  pitch: {
    backgroundColor: 'rgba(42,112,28,0.58)',
    borderColor: 'rgba(206,255,154,0.8)',
    borderRadius: 6,
    borderWidth: 1,
    flex: 1,
    overflow: 'hidden',
  },
  pitchCircle: {
    borderColor: 'rgba(230,255,220,0.72)',
    borderRadius: 999,
    borderWidth: 1,
    height: 72,
    left: '50%',
    position: 'absolute',
    top: '50%',
    transform: [{ translateX: -36 }, { translateY: -36 }],
    width: 72,
  },
  pitchHalfLine: {
    backgroundColor: 'rgba(230,255,220,0.6)',
    height: '100%',
    left: '50%',
    position: 'absolute',
    width: 1,
  },
  pitchPanel: {
    flex: 1,
    minWidth: 0,
    padding: 8,
    position: 'relative',
  },
  playerChip: {
    alignItems: 'center',
    gap: 0,
    position: 'absolute',
    transform: [{ translateX: -43 }, { translateY: -29 }],
    width: 86,
  },
  playerChipInner: {
    alignItems: 'center',
    gap: 0,
    justifyContent: 'center',
    overflow: 'visible',
  },
  playerChipSelected: {
    shadowColor: '#8DEB2F',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 10,
  },
  playerChipWithRoles: {
    elevation: 12,
    zIndex: 12,
  },
  playerChipWarning: {
    shadowColor: '#FFB428',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 8,
  },
  playerChipDanger: {
    shadowColor: '#FF515D',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.75,
    shadowRadius: 8,
  },
  roleBadge: {
    alignItems: 'center',
    backgroundColor: '#8DEB2F',
    borderRadius: 999,
    elevation: 14,
    height: 10,
    justifyContent: 'center',
    shadowColor: '#8DEB2F',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 5,
    width: 10,
  },
  playerNumber: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '900',
    left: 0,
    lineHeight: 10,
    position: 'absolute',
    right: 0,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowRadius: 3,
    top: 15,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }],
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#63C72D',
    borderColor: '#A6F16B',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    height: 25,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  profileHint: {
    color: '#8DEB2F',
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 12,
    marginTop: 2,
  },
  profileAttributeCard: {
    backgroundColor: 'rgba(2,12,24,0.74)',
    borderColor: 'rgba(145,185,225,0.28)',
    borderRadius: 7,
    borderWidth: 1,
    flex: 1,
    gap: 3,
    minWidth: '48%',
    padding: 6,
  },
  profileAttributeCardTitle: {
    color: '#EAF3FF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
    textTransform: 'uppercase',
  },
  profileAttributeFill: {
    backgroundColor: '#8DEB2F',
    borderRadius: 999,
    height: '100%',
  },
  profileAttributeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  profileAttributeLabel: {
    color: '#AFC7D8',
    flex: 1,
    fontSize: 8,
    fontWeight: '800',
    lineHeight: 10,
  },
  profileAttributeLabelRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  profileAttributeLine: {
    gap: 2,
  },
  profileAttributeTrack: {
    backgroundColor: 'rgba(145,185,225,0.18)',
    borderRadius: 999,
    height: 3,
    overflow: 'hidden',
  },
  profileAttributeValue: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
  },
  profileAttributesAverage: {
    color: '#8DEB2F',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  profileAttributesHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  profileAttributesTitle: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  profileHeroCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(2,12,24,0.66)',
    borderColor: 'rgba(141,235,47,0.35)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 8,
  },
  profileIdentityBlock: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  profileJerseyFrame: {
    alignItems: 'center',
    height: 64,
    justifyContent: 'center',
    shadowColor: '#8DEB2F',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 10,
    width: 68,
  },
  profileJerseyNumber: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    position: 'absolute',
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowRadius: 4,
    top: 29,
  },
  profileMetric: {
    backgroundColor: 'rgba(8,30,50,0.7)',
    borderColor: 'rgba(145,185,225,0.22)',
    borderRadius: 6,
    borderWidth: 1,
    flex: 1,
    minWidth: '31%',
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  profileMetricLabel: {
    color: '#AFC7D8',
    fontSize: 8,
    fontWeight: '800',
    lineHeight: 10,
  },
  profileMetricValue: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  profileModalBody: {
    gap: 7,
    paddingBottom: 2,
  },
  profilePlayerMeta: {
    color: '#C4D3E4',
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 11,
  },
  profilePlayerName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    lineHeight: 17,
  },
  profilePotentialPill: {
    backgroundColor: 'rgba(145,185,225,0.16)',
    borderColor: 'rgba(145,185,225,0.38)',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  profilePotentialValue: {
    color: '#EAF3FF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  profileQuickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  profileRatingPill: {
    backgroundColor: '#8DEB2F',
    borderColor: '#C7FF8C',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  profileRatingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  profileRatingValue: {
    color: '#071524',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  profileScroll: {
    maxHeight: 282,
  },
  roundButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(4,21,36,0.7)',
    borderColor: 'rgba(220,235,255,0.46)',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  saveHeaderButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.78)',
    borderColor: 'rgba(145,185,225,0.5)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    height: 38,
    justifyContent: 'center',
    minWidth: 112,
    paddingHorizontal: 8,
  },
  saveHeaderText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    lineHeight: 13,
  },
  savedState: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  savedText: {
    color: '#8DEB2F',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  savePanel: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    height: 31,
  },
  saveDock: {
    alignItems: 'center',
    bottom: 14,
    flexDirection: 'row',
    gap: 5,
    height: 31,
    position: 'absolute',
    right: 14,
    zIndex: 4,
  },
  screen: {
    flex: 1,
    overflow: 'hidden',
  },
  secondaryButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.72)',
    borderColor: 'rgba(145,185,225,0.4)',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    height: 25,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  secondaryText: {
    color: '#EAF3FF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  sectionTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  selectButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.78)',
    borderColor: 'rgba(145,185,225,0.48)',
    borderRadius: 6,
    borderWidth: 1,
    flexDirection: 'row',
    height: 19,
    justifyContent: 'space-between',
    minWidth: 102,
    paddingHorizontal: 6,
  },
  selectText: {
    color: '#8DEB2F',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  selectedPill: {
    backgroundColor: 'rgba(141,235,47,0.1)',
    borderRadius: 6,
    color: '#8DEB2F',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
    maxWidth: 170,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  shirtIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(238,248,255,0.9)',
    borderColor: '#8DEB2F',
    borderRadius: 999,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center',
    overflow: 'visible',
    position: 'relative',
    shadowColor: '#8DEB2F',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 8,
    width: 40,
  },
  sideColumn: {
    flex: 0.3,
    gap: 5,
    minWidth: 0,
  },
  subName: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '900',
    lineHeight: 10,
  },
  subNumber: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,235,47,0.15)',
    borderColor: 'rgba(141,235,47,0.45)',
    borderRadius: 5,
    borderWidth: 1,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  subNumberText: {
    color: '#B7FF4A',
    fontSize: 8,
    fontWeight: '900',
  },
  subPosition: {
    color: '#C4D3E4',
    fontSize: 8.5,
    fontWeight: '800',
    lineHeight: 10,
  },
  subRow: {
    alignItems: 'center',
    backgroundColor: 'rgba(5,24,42,0.84)',
    borderColor: 'rgba(141,235,47,0.28)',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 4,
    height: 35,
    paddingHorizontal: 5,
    paddingRight: 5,
  },
  subRowContent: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  subMoveHandle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  subActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  subOverallBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,235,47,0.14)',
    borderColor: 'rgba(141,235,47,0.48)',
    borderRadius: 999,
    borderWidth: 1,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  subOverallText: {
    color: '#DDFBCB',
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
  },
  subsPanel: {
    backgroundColor: 'rgba(4,21,36,0.82)',
    borderColor: 'rgba(145,185,225,0.5)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
    bottom: 8,
    left: 8,
    padding: 6,
    position: 'absolute',
    top: 8,
    width: 158,
    zIndex: 2,
  },
  subsScroll: {
    flex: 1,
  },
  subsScrollContent: {
    gap: 6,
    paddingBottom: 4,
  },
  subTextBlock: {
    flex: 1,
    minWidth: 0,
    paddingRight: 2,
  },
  substitutesCard: {
    flex: 0.28,
    minWidth: 0,
  },
  subsPanelInline: {
    flex: 1,
    gap: 6,
    minHeight: 0,
  },
  starterIdentity: {
    flex: 1,
    gap: 1,
    minWidth: 0,
  },
  starterMeta: {
    color: '#AFC7D8',
    fontSize: 7.5,
    fontWeight: '800',
    lineHeight: 9,
  },
  starterName: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
  starterOrder: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,235,47,0.12)',
    borderColor: 'rgba(141,235,47,0.4)',
    borderRadius: 6,
    borderWidth: 1,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  starterOrderText: {
    color: '#8DEB2F',
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
  },
  starterOverall: {
    alignItems: 'center',
    backgroundColor: 'rgba(141,235,47,0.14)',
    borderColor: 'rgba(141,235,47,0.5)',
    borderRadius: 999,
    borderWidth: 1,
    height: 25,
    justifyContent: 'center',
    width: 25,
  },
  starterOverallText: {
    color: '#DDFBCB',
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
  },
  starterPositionBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.86)',
    borderColor: 'rgba(145,185,225,0.38)',
    borderRadius: 5,
    borderWidth: 1,
    height: 24,
    justifyContent: 'center',
    width: 34,
  },
  starterPositionText: {
    color: '#8DEB2F',
    fontSize: 7,
    fontWeight: '900',
    lineHeight: 9,
  },
  starterRow: {
    alignItems: 'center',
    backgroundColor: 'rgba(5,24,42,0.78)',
    borderColor: 'rgba(145,185,225,0.22)',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    minHeight: 34,
    paddingHorizontal: 6,
  },
  starterRowSelected: {
    backgroundColor: 'rgba(141,235,47,0.12)',
    borderColor: '#8DEB2F',
  },
  startersPanel: {
    flex: 0.42,
    gap: 6,
    minWidth: 0,
  },
  startersScroll: {
    flex: 1,
    minHeight: 0,
  },
  startersScrollContent: {
    gap: 5,
    paddingBottom: 4,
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
    zIndex: 4,
  },
  instructionModal: {
    backgroundColor: 'rgba(4,21,36,0.96)',
    borderColor: 'rgba(145,185,225,0.62)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 9,
    maxWidth: 390,
    padding: 10,
    width: '48%',
  },
  playerProfileModal: {
    backgroundColor: 'rgba(4,21,36,0.97)',
    borderColor: 'rgba(141,235,47,0.46)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 9,
    maxWidth: 540,
    padding: 10,
    shadowColor: '#8DEB2F',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    width: '64%',
  },
  workspace: {
    alignItems: 'stretch',
    flex: 1,
    flexDirection: 'row',
    minHeight: 0,
    overflow: 'hidden',
  },
});
