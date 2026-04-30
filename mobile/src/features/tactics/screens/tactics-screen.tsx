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
  RWB: 'PID',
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
    slot('GK', 'GK', 50, 91, 1),
    slot('LCB', 'CB', 30, 75, 2),
    slot('CB', 'CB', 50, 77, 3),
    slot('RCB', 'CB', 70, 75, 4),
    slot('LWB', 'LWB', 16, 52, 5),
    slot('LCM', 'CM', 38, 51, 6),
    slot('DM', 'DM', 50, 58, 7),
    slot('RCM', 'CM', 62, 51, 8),
    slot('RWB', 'RWB', 84, 52, 9),
    slot('LST', 'ST', 42, 22, 10),
    slot('RST', 'ST', 58, 22, 11),
  ],
  FIVE_THREE_TWO: [
    slot('GK', 'GK', 50, 91, 1),
    slot('LWB', 'LWB', 13, 73, 2),
    slot('LCB', 'CB', 32, 77, 3),
    slot('CB', 'CB', 50, 79, 4),
    slot('RCB', 'CB', 68, 77, 5),
    slot('RWB', 'RWB', 87, 73, 6),
    slot('LCM', 'CM', 35, 51, 7),
    slot('CM', 'CM', 50, 55, 8),
    slot('RCM', 'CM', 65, 51, 9),
    slot('LST', 'ST', 42, 22, 10),
    slot('RST', 'ST', 58, 22, 11),
  ],
};

export function TacticsScreen() {
  const scale = useGameScale();
  const queryClient = useQueryClient();
  const pitchRef = useRef<View>(null);
  const [localTactic, setLocalTactic] = useState<LocalTactic | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [instructionPlayerId, setInstructionPlayerId] = useState<string | null>(null);
  const [profilePlayerId, setProfilePlayerId] = useState<string | null>(null);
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
                  accessibilityLabel="Changer formation"
                  onPress={changeFormation}
                  style={({ pressed }) => [styles.headerAction, pressed && styles.pressed]}>
                  <Users color="#8DEB2F" size={scale.s(17)} strokeWidth={2.5} />
                  <View>
                    <AppText style={styles.actionLabel}>Formation</AppText>
                    <AppText style={styles.actionValue}>{formationLabels[localTactic.formation]}</AppText>
                  </View>
                  <ChevronDown color="#C4D3E4" size={scale.s(14)} />
                </Pressable>
              </HudPanel>

              <View style={[styles.workspace, { gap: scale.s(5) }]}>
                <HudPanel style={styles.pitchPanel}>
                  <View style={styles.subsPanel}>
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
                            <AppText numberOfLines={1} style={styles.subName}>
                              {shortName(player.displayName)}
                            </AppText>
                            <AppText style={styles.subPosition}>{positionLabels[player.position]}</AppText>
                          </View>
                          <Move color="#8DEB2F" size={scale.s(10)} strokeWidth={2.4} />
                        </DraggablePlayer>
                      ))}
                    </ScrollView>
                  </View>
                  <View ref={pitchRef} testID="tactics-pitch" style={styles.pitch}>
                    <View style={styles.pitchHalfLine} />
                    <View style={styles.pitchCircle} />
                    <View style={styles.boxTop} />
                    <View style={styles.boxBottom} />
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
                </HudPanel>

                <View style={styles.sideColumn}>
                  <HudPanel style={styles.collectivePanel}>
                    <View style={styles.sectionTitleRow}>
                      <Users color="#EAF3FF" size={scale.s(12)} />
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
                </View>
              </View>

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
                  <View style={styles.instructionModal}>
                    <View style={styles.modalHeader}>
                      <View style={styles.sectionTitleRow}>
                        <Shirt color="#8DEB2F" size={scale.s(14)} />
                        <View>
                          <AppText style={styles.modalTitle}>Fiche joueur</AppText>
                          <AppText style={styles.modalSubtitle}>
                            {profilePlayer
                              ? `N°${profilePlayer.jerseyNumber ?? '-'} ${profilePlayer.displayName}`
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
                      <View style={styles.profileModalBody}>
                        <InfoLine label="Poste naturel" value={positionLabels[profilePlayer.position]} />
                        <InfoLine label="Âge" value={`${profilePlayer.age ?? '-'} ans`} />
                        <InfoLine label="Note générale" value={`${profilePlayer.overall ?? '-'}`} />
                        <InfoLine label="Potentiel" value={`${profilePlayer.potential ?? '-'}`} />
                        <InfoLine label="Moral" value={`${profilePlayer.morale ?? '-'}%`} />
                        <InfoLine label="Fatigue" value={`${profilePlayer.fatigue ?? '-'}%`} />
                        <InfoLine label="Attitude" value={personalityLabel(profilePlayer.personality)} />
                        <InfoLine label="Statut" value={statusLabel(profilePlayer.status)} />
                        <AppText style={styles.profileHint}>
                          Glissez ce joueur vers un emplacement du terrain pour faire un remplacement.
                        </AppText>
                      </View>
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
    <>
      {playerRoles.length > 0 && (
        <View style={styles.chipRoleRow}>
          {playerRoles.slice(0, 2).map((role) => (
            <RoleBadge key={role} role={role} />
          ))}
        </View>
      )}
      <View style={styles.shirtIcon}>
        <Shirt color={toneColor} size={22} strokeWidth={1.8} />
        <AppText style={[styles.playerNumber, { color: toneColor }]}>
          {slot.player?.jerseyNumber ?? slot.sortOrder}
        </AppText>
      </View>
      <AppText numberOfLines={1} style={[styles.chipName, fitTone === 'danger' && styles.chipNameDanger]}>
        {slot.player ? shortName(slot.player.displayName) : 'Libre'}
      </AppText>
      <AppText style={[styles.chipPosition, { color: toneColor }]}>{positionLabels[slot.position]}</AppText>
    </>
  );
  const chipStyle: StyleProp<ViewStyle> = [
    styles.playerChip,
    {
      left: `${slot.x}%` as `${number}%`,
      top: `${slot.y}%` as `${number}%`,
    },
    selected && styles.playerChipSelected,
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
      <Icon color="#071524" size={7} strokeWidth={2.6} />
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
      distance: Math.hypot(slotItem.x - x, slotItem.y - y),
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
  boxBottom: {
    alignSelf: 'center',
    borderColor: 'rgba(206,255,154,0.76)',
    borderWidth: 1,
    bottom: 0,
    height: '17%',
    position: 'absolute',
    width: '48%',
  },
  boxTop: {
    alignSelf: 'center',
    borderColor: 'rgba(206,255,154,0.76)',
    borderTopWidth: 0,
    borderWidth: 1,
    height: '17%',
    position: 'absolute',
    top: 0,
    width: '48%',
  },
  centerState: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  chipName: {
    backgroundColor: 'rgba(0,9,18,0.82)',
    borderRadius: 4,
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
    maxWidth: 54,
    paddingHorizontal: 3,
    textAlign: 'center',
  },
  chipNameDanger: {
    color: '#FFD1D1',
  },
  chipPosition: {
    color: '#B7FF4A',
    fontSize: 8,
    fontWeight: '900',
    lineHeight: 10,
    textAlign: 'center',
  },
  chipRoleRow: {
    flexDirection: 'row',
    gap: 2,
    position: 'absolute',
    right: 0,
    top: -7,
    zIndex: 3,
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
    flex: 1,
    justifyContent: 'space-between',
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
    fontSize: 10,
    fontWeight: '800',
    lineHeight: 12,
  },
  optionRow: {
    alignItems: 'center',
    borderTopColor: 'rgba(145,185,225,0.16)',
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 7,
    minHeight: 22,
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
    marginLeft: 118,
    overflow: 'hidden',
  },
  pitchCircle: {
    alignSelf: 'center',
    borderColor: 'rgba(230,255,220,0.72)',
    borderRadius: 999,
    borderWidth: 1,
    height: 72,
    position: 'absolute',
    top: '41%',
    width: 72,
  },
  pitchHalfLine: {
    backgroundColor: 'rgba(230,255,220,0.6)',
    height: 1,
    position: 'absolute',
    top: '50%',
    width: '100%',
  },
  pitchPanel: {
    flex: 0.62,
    minWidth: 0,
    padding: 8,
  },
  playerChip: {
    alignItems: 'center',
    gap: 1,
    position: 'absolute',
    transform: [{ translateX: -28 }, { translateY: -25 }],
    width: 56,
  },
  playerChipInner: {
    alignItems: 'center',
    gap: 1,
    justifyContent: 'center',
  },
  playerChipSelected: {
    shadowColor: '#8DEB2F',
    shadowOffset: { height: 0, width: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 10,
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
    height: 12,
    justifyContent: 'center',
    width: 12,
  },
  playerNumber: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    left: 0,
    lineHeight: 13,
    position: 'absolute',
    right: 0,
    textAlign: 'center',
    top: 5,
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
    marginTop: 4,
  },
  profileModalBody: {
    gap: 4,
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
    height: 20,
    justifyContent: 'space-between',
    minWidth: 116,
    paddingHorizontal: 7,
  },
  selectText: {
    color: '#8DEB2F',
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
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
    height: 25,
    justifyContent: 'center',
    width: 30,
  },
  sideColumn: {
    flex: 0.38,
    gap: 5,
    minWidth: 0,
  },
  subName: {
    color: '#FFFFFF',
    fontSize: 8,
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
    fontSize: 8,
    fontWeight: '800',
    lineHeight: 10,
  },
  subRow: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.72)',
    borderColor: 'rgba(145,185,225,0.34)',
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    height: 31,
    paddingHorizontal: 5,
  },
  subRowContent: {
    flexDirection: 'row',
    gap: 6,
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
    width: 114,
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
  workspace: {
    alignItems: 'stretch',
    flex: 1,
    flexDirection: 'row',
    minHeight: 0,
    overflow: 'hidden',
  },
});
