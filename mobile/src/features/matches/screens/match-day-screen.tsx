import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CirclePlay, Mic2, Newspaper, RefreshCw, ShieldCheck, SkipForward } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import * as ReactNative from 'react-native';
import {
  ActivityIndicator,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ClubAssetImage } from '@/features/clubs/components/club-asset-image';
import {
  getMatchPressConference,
  simulateNextMatch,
  submitMatchPressConference,
  type MatchPressConference,
  type MatchSimulationResult,
} from '@/features/matches/api/matches-api';
import { getMatchLiveStatus } from '@/features/matches/match-live-status';
import { AppText } from '@/shared/components/app-text';
import { type GameScale, useGameScale } from '@/shared/layout/game-scale';

const stadiumBackground = require('../../../../assets/backgroundnologo.png');
const skippedAnswerText = 'Question ignorée.';

function textStyle(scale: GameScale, size: number, extra?: object) {
  return [{ fontSize: scale.fs(size), lineHeight: scale.fs(size + 3) }, extra];
}

export function MatchDayScreen() {
  const scale = useGameScale();
  const queryClient = useQueryClient();
  const { height, width } = ReactNative.useWindowDimensions();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [skippedAnswers, setSkippedAnswers] = useState<Record<string, boolean>>({});
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [lastResult, setLastResult] = useState<MatchSimulationResult | null>(null);
  const [localMessage, setLocalMessage] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const conferenceQuery = useQuery({
    queryFn: getMatchPressConference,
    queryKey: ['match-press-conference'],
  });
  const conference = conferenceQuery.data?.conference ?? null;
  const submitMutation = useMutation({
    mutationFn: (input: Parameters<typeof submitMatchPressConference>[0]) =>
      submitMatchPressConference(input),
    onSuccess: () => {
      setAnswers({});
      setSkippedAnswers({});
      setLocalMessage('Conférence publiée dans l’actualité.');
      queryClient.invalidateQueries({ queryKey: ['match-press-conference'] });
      queryClient.invalidateQueries({ queryKey: ['my-division-news'] });
    },
  });
  const simulateMutation = useMutation({
    mutationFn: () => simulateNextMatch(),
    onSuccess: (result) => {
      setLastResult(result);
      setLocalMessage('Match terminé. Réponds maintenant aux questions d’après-match.');
      queryClient.invalidateQueries({ queryKey: ['match-press-conference'] });
      queryClient.invalidateQueries({ queryKey: ['my-season'] });
      queryClient.invalidateQueries({ queryKey: ['my-division-news'] });
    },
  });

  useEffect(() => {
    if (!conference) {
      return;
    }
    setAnswers(Object.fromEntries(conference.questions.map((question) => [question.id, ''])));
    setSkippedAnswers({});
    setActiveQuestionIndex(0);
    setLocalMessage(null);
  }, [conference?.fixture.id, conference?.stage, conference?.submitted]);

  useEffect(() => {
    const intervalId = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => clearInterval(intervalId);
  }, []);

  const canSubmit = useMemo(
    () =>
      Boolean(conference) &&
      conference?.canSubmit,
    [conference],
  );
  const liveStatus = conference ? getMatchLiveStatus(conference.fixture, nowMs) : 'unknown';
  const isCurrentMatchLive = liveStatus === 'live';
  const shouldShowMatchAction =
    conference?.stage === 'PRE_MATCH' && (conference.submitted || !conference.canSubmit);

  const submitConference = () => {
    if (conference && !conference.canSubmit) {
      setLocalMessage('La conférence est fermée: le délai de 10 minutes avant le match est passé.');
      return;
    }
    if (!conference || !canSubmit) {
      setLocalMessage('La conférence ne peut pas être publiée maintenant.');
      return;
    }

    submitMutation.mutate({
      answers: conference.questions.map((question) => ({
        answer: getSubmittedAnswer(question.id),
        questionId: question.id,
      })),
      fixtureId: conference.fixture.id,
      stage: conference.stage,
    });
  };
  const activeQuestion =
    conference?.questions[Math.min(activeQuestionIndex, Math.max(0, conference.questions.length - 1))] ?? null;
  const activeQuestionIsLast = Boolean(conference && activeQuestionIndex >= conference.questions.length - 1);
  const isWideConferenceLayout = width > height && width >= 700;
  const answerInputHeight = isWideConferenceLayout ? Math.max(scale.s(76), 76) : scale.s(68);
  const answerInputMaxHeight = isWideConferenceLayout ? Math.max(scale.s(88), 88) : scale.s(76);
  const answerInputMinHeight = isWideConferenceLayout ? Math.max(scale.s(72), 72) : scale.s(58);
  const contentBottomPadding = isWideConferenceLayout ? scale.s(48) : scale.s(46);

  function getSubmittedAnswer(questionId: string) {
    const answer = (answers[questionId] ?? '').trim();
    return answer.length >= 2 ? answer : skippedAnswerText;
  }

  function goToNextQuestion() {
    if (!activeQuestion || !conference || activeQuestionIsLast) {
      return;
    }

    const answer = (answers[activeQuestion.id] ?? '').trim();
    if (answer.length < 2) {
      setSkippedAnswers((current) => ({ ...current, [activeQuestion.id]: true }));
    }
    setActiveQuestionIndex((current) => Math.min(current + 1, conference.questions.length - 1));
    setLocalMessage(null);
  }

  function ignoreActiveQuestion() {
    if (!activeQuestion || !conference) {
      return;
    }

    setAnswers((current) => ({ ...current, [activeQuestion.id]: '' }));
    setSkippedAnswers((current) => ({ ...current, [activeQuestion.id]: true }));
    setLocalMessage(activeQuestionIsLast ? 'Question ignorée. Tu peux publier la conférence.' : null);

    if (!activeQuestionIsLast) {
      setActiveQuestionIndex((current) => Math.min(current + 1, conference.questions.length - 1));
    }
  }

  return (
    <ImageBackground resizeMode="cover" source={stadiumBackground} style={styles.background} testID="match-day-background">
      <View style={styles.backdrop} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardLayout}>
        <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
          <View
            testID="match-day-content"
            style={[
              styles.content,
              {
                gap: scale.s(4),
                paddingBottom: contentBottomPadding,
                paddingHorizontal: scale.sx(18),
                paddingTop: scale.sy(12),
              },
            ]}>
            <LogoTitle scale={scale} title="Match" />

            {conferenceQuery.isLoading ? (
              <View style={[styles.panel, { borderRadius: scale.s(8), padding: scale.s(5) }]}>
                <ActivityIndicator color="#8DFF1A" />
              </View>
            ) : conferenceQuery.isError ? (
              <MessagePanel
                actionLabel="Réessayer"
                message="Impossible de charger la conférence de presse."
                onAction={() => conferenceQuery.refetch()}
                scale={scale}
              />
            ) : conference ? (
              <View
                style={[styles.panel, { borderRadius: scale.s(8), gap: scale.s(4), padding: scale.s(5) }]}
                testID="match-conference-panel">
                <View style={[styles.panelHeader, { minHeight: scale.s(28) }]}>
                  <AppText style={textStyle(scale, 11, styles.panelTitle)}>Conférence de presse</AppText>
                  <View style={[styles.livePill, { gap: scale.s(5), paddingHorizontal: scale.s(7), paddingVertical: scale.s(3) }]}>
                    <Mic2 color="#8DFF1A" size={scale.s(12)} strokeWidth={2.6} />
                    <AppText style={textStyle(scale, 8, styles.liveText)}>El Heddaf TV</AppText>
                  </View>
                </View>
                <MatchHeader conference={conference} scale={scale} />

                {conference.stage === 'PRE_MATCH' && conference.submitted ? (
                  <View style={[styles.publishedCard, { borderRadius: scale.s(7), gap: scale.s(6), padding: scale.s(7) }]}>
                    <ShieldCheck color="#8DFF1A" size={scale.s(16)} strokeWidth={2.6} />
                    <View style={styles.publishedTextBlock}>
                      <AppText style={textStyle(scale, 10, styles.publishedTitle)}>Conférence publiée</AppText>
                      <AppText style={textStyle(scale, 8, styles.publishedText)}>
                        {isCurrentMatchLive
                          ? 'Le match est en cours. Le score tombera automatiquement après le coup de sifflet final.'
                          : 'Les réponses sont dans l’actualité. Tu peux jouer le match.'}
                      </AppText>
                    </View>
                  </View>
                ) : conference.stage === 'PRE_MATCH' && !conference.canSubmit ? (
                  <View style={[styles.publishedCard, { borderRadius: scale.s(7), gap: scale.s(6), padding: scale.s(7) }]}>
                    <ShieldCheck color="#FFD166" size={scale.s(16)} strokeWidth={2.6} />
                    <View style={styles.publishedTextBlock}>
                      <AppText style={textStyle(scale, 10, styles.publishedTitle)}>Conférence fermée</AppText>
                      <AppText style={textStyle(scale, 8, styles.publishedText)}>
                        {isCurrentMatchLive
                          ? 'Le match est en cours. Tu pourras répondre à la conférence après-match après le coup de sifflet final.'
                          : 'La presse ferme 10 minutes avant le coup d’envoi. Tu peux jouer le match, sans bonus moral de conférence.'}
                      </AppText>
                    </View>
                  </View>
                ) : activeQuestion ? (
                  <View style={[styles.questionComposer, { gap: scale.s(4) }]}>
                    <View style={[styles.questionSteps, { gap: scale.s(4) }]}>
                    {conference.questions.map((question, index) => (
                      <Pressable
                        key={question.id}
                        accessibilityLabel={`Question ${index + 1}`}
                        accessibilityRole="button"
                        onPress={() => setActiveQuestionIndex(index)}
                        style={({ pressed }) => [
                          styles.questionStep,
                          index === activeQuestionIndex && styles.questionStepActive,
                          ((answers[question.id] ?? '').trim().length >= 2 || skippedAnswers[question.id]) && styles.questionStepDone,
                          { borderRadius: scale.s(6), minHeight: scale.s(25) },
                          pressed && styles.pressed,
                        ]}
                        testID={`question-step-${index + 1}`}>
                        <AppText
                          style={[
                            textStyle(scale, 8, styles.questionStepText),
                            index === activeQuestionIndex && styles.questionStepTextActive,
                          ]}>
                          Q{index + 1}
                        </AppText>
                      </Pressable>
                    ))}
                    </View>

                    <View
                      style={[
                        styles.questionCard,
                        isWideConferenceLayout && styles.questionCardWide,
                        { borderRadius: scale.s(7), gap: scale.s(5), padding: scale.s(7) },
                      ]}
                      testID="active-question-card">
                      <View
                        style={[
                          styles.questionPromptBlock,
                          isWideConferenceLayout && styles.questionPromptBlockWide,
                          { gap: scale.s(2) },
                        ]}
                        testID="active-question-prompt">
                        <AppText style={textStyle(scale, 8, styles.questionIndex)}>Question {activeQuestionIndex + 1}/3</AppText>
                        <ScrollView
                          showsVerticalScrollIndicator={false}
                          style={{ maxHeight: scale.s(isWideConferenceLayout ? 74 : 52) }}>
                          <AppText style={textStyle(scale, 10, styles.questionText)}>{activeQuestion.prompt}</AppText>
                        </ScrollView>
                      </View>
                      <TextInput
                        accessibilityLabel={`Réponse question ${activeQuestionIndex + 1}`}
                        multiline
                        onChangeText={(value) => {
                          setAnswers((current) => ({ ...current, [activeQuestion.id]: value }));
                          setSkippedAnswers((current) => ({ ...current, [activeQuestion.id]: false }));
                        }}
                        placeholder="Réponse du manager..."
                        placeholderTextColor="#88A998"
                        scrollEnabled
                        style={[
                          styles.answerInput,
                          {
                            borderRadius: scale.s(7),
                            fontSize: scale.fs(10),
                            flex: isWideConferenceLayout ? 1 : undefined,
                            height: answerInputHeight,
                            lineHeight: scale.fs(14),
                            maxHeight: answerInputMaxHeight,
                            minHeight: answerInputMinHeight,
                            paddingHorizontal: scale.s(7),
                            paddingVertical: scale.s(6),
                          },
                        ]}
                        textAlignVertical="top"
                        value={answers[activeQuestion.id] ?? ''}
                      />
                    </View>
                  </View>
                ) : null}

                {localMessage ? <AppText style={textStyle(scale, 8, styles.infoText)}>{localMessage}</AppText> : null}
                {submitMutation.error || simulateMutation.error ? (
                  <AppText style={textStyle(scale, 8, styles.errorText)}>
                    {submitMutation.error instanceof Error
                      ? submitMutation.error.message
                      : simulateMutation.error instanceof Error
                        ? simulateMutation.error.message
                        : 'Action impossible.'}
                  </AppText>
                ) : null}

                <View style={[styles.actionsRow, { gap: scale.s(5) }]}>
                  {shouldShowMatchAction ? (
                    <Pressable
                      accessibilityLabel={isCurrentMatchLive ? 'Match en cours' : 'Jouer le match'}
                      accessibilityRole="button"
                      disabled={simulateMutation.isPending || isCurrentMatchLive}
                      onPress={() => simulateMutation.mutate()}
                      style={({ pressed }) => [
                        styles.primaryButton,
                        { borderRadius: scale.s(6), gap: scale.s(5), minHeight: scale.s(31), paddingHorizontal: scale.s(7) },
                        isCurrentMatchLive && styles.disabledButton,
                        pressed && styles.pressed,
                      ]}>
                      <CirclePlay color="#FFFFFF" size={scale.s(14)} strokeWidth={2.5} />
                      <AppText style={textStyle(scale, 8, styles.primaryButtonText)}>
                        {isCurrentMatchLive ? 'Match en cours' : simulateMutation.isPending ? 'Simulation...' : 'Jouer le match'}
                      </AppText>
                    </Pressable>
                  ) : activeQuestion ? (
                    <>
                      <Pressable
                        accessibilityLabel="Ignorer la question"
                        accessibilityRole="button"
                        onPress={ignoreActiveQuestion}
                        style={({ pressed }) => [
                          styles.secondaryButton,
                          { borderRadius: scale.s(6), gap: scale.s(4), minHeight: scale.s(31), paddingHorizontal: scale.s(7) },
                          pressed && styles.pressed,
                        ]}>
                        <SkipForward color="#D6F6DE" size={scale.s(13)} strokeWidth={2.5} />
                        <AppText style={textStyle(scale, 8, styles.secondaryButtonText)}>Ignorer</AppText>
                      </Pressable>
                      {activeQuestionIsLast ? (
                        <Pressable
                          accessibilityLabel="Publier la conférence"
                          accessibilityRole="button"
                          disabled={submitMutation.isPending}
                          onPress={submitConference}
                          style={({ pressed }) => [
                            styles.primaryButton,
                            { borderRadius: scale.s(6), gap: scale.s(5), minHeight: scale.s(31), paddingHorizontal: scale.s(7) },
                            pressed && styles.pressed,
                          ]}>
                          <Newspaper color="#FFFFFF" size={scale.s(14)} strokeWidth={2.5} />
                          <AppText style={textStyle(scale, 8, styles.primaryButtonText)}>
                            {submitMutation.isPending ? 'Publication...' : 'Publier la conférence'}
                          </AppText>
                        </Pressable>
                      ) : (
                        <Pressable
                          accessibilityLabel="Suivant"
                          accessibilityRole="button"
                          onPress={goToNextQuestion}
                          style={({ pressed }) => [
                            styles.primaryButton,
                            { borderRadius: scale.s(6), gap: scale.s(5), minHeight: scale.s(31), paddingHorizontal: scale.s(7) },
                            pressed && styles.pressed,
                          ]}>
                          <ArrowRight color="#FFFFFF" size={scale.s(14)} strokeWidth={2.5} />
                          <AppText style={textStyle(scale, 8, styles.primaryButtonText)}>Suivant</AppText>
                        </Pressable>
                      )}
                    </>
                  ) : (
                    <Pressable
                      accessibilityLabel="Publier la conférence"
                      accessibilityRole="button"
                      disabled={submitMutation.isPending}
                      onPress={submitConference}
                      style={({ pressed }) => [
                        styles.primaryButton,
                        { borderRadius: scale.s(6), gap: scale.s(5), minHeight: scale.s(31), paddingHorizontal: scale.s(7) },
                        pressed && styles.pressed,
                      ]}>
                      <Newspaper color="#FFFFFF" size={scale.s(14)} strokeWidth={2.5} />
                      <AppText style={textStyle(scale, 8, styles.primaryButtonText)}>
                        {submitMutation.isPending ? 'Publication...' : 'Publier la conférence'}
                      </AppText>
                    </Pressable>
                  )}
                </View>

                {lastResult ? <ResultStrip result={lastResult} scale={scale} /> : null}
              </View>
            ) : (
              <MessagePanel
                actionLabel="Rafraichir"
                message="Aucun match ou interview en attente."
                onAction={() => conferenceQuery.refetch()}
                scale={scale}
              />
            )}
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

function LogoTitle({ scale, title }: { scale: GameScale; title: string }) {
  return (
    <View style={[styles.logoArea, { height: scale.s(42) }]}>
      <AppText style={textStyle(scale, 18, styles.logoMain)}>DZ</AppText>
      <View style={styles.logoTextBlock}>
        <AppText style={textStyle(scale, 9, styles.logoFootball)}>Football</AppText>
        <AppText style={textStyle(scale, 10, styles.logoYear)}>2026</AppText>
      </View>
      <View style={[styles.pageTitleRow, { gap: scale.s(8), marginTop: scale.s(-2) }]}>
        <View style={[styles.titleLine, { width: scale.s(28) }]} />
        <AppText style={textStyle(scale, 13, styles.pageTitle)}>{title}</AppText>
        <View style={[styles.titleLine, { width: scale.s(28) }]} />
      </View>
    </View>
  );
}

function MatchHeader({ conference, scale }: { conference: MatchPressConference; scale: GameScale }) {
  const stageLabel = conference.stage === 'PRE_MATCH' ? 'Avant-match' : 'Après-match';
  const scoreLabel =
    conference.fixture.homeScore === null || conference.fixture.awayScore === null
      ? 'VS'
      : `${conference.fixture.homeScore} - ${conference.fixture.awayScore}`;

  return (
    <View style={[styles.matchHeader, { borderRadius: scale.s(7), gap: scale.s(3), padding: scale.s(6) }]}>
      <View style={styles.matchMetaRow}>
        <AppText style={textStyle(scale, 8, styles.stageText)}>{stageLabel}</AppText>
        <AppText style={textStyle(scale, 7, styles.importanceText)}>{conference.importance.label}</AppText>
      </View>
      <View style={[styles.versusRow, { gap: scale.s(6) }]}>
        <View style={styles.conferenceTeam}>
          <ClubAssetImage
            fallback={<ShieldCheck color="#EAF3FF" size={scale.s(11)} strokeWidth={2.4} />}
            size={scale.s(22)}
            style={styles.conferenceCrest}
            url={conference.fixture.homeCrestUrl}
          />
          <AppText numberOfLines={1} style={textStyle(scale, 10, styles.teamName)}>{conference.fixture.homeClubName}</AppText>
        </View>
        <AppText style={textStyle(scale, 15, styles.scoreText)}>{scoreLabel}</AppText>
        <View style={[styles.conferenceTeam, styles.conferenceTeamAway]}>
          <ClubAssetImage
            fallback={<ShieldCheck color="#EAF3FF" size={scale.s(11)} strokeWidth={2.4} />}
            size={scale.s(22)}
            style={styles.conferenceCrest}
            url={conference.fixture.awayCrestUrl}
          />
          <AppText numberOfLines={1} style={textStyle(scale, 10, styles.teamName)}>{conference.fixture.awayClubName}</AppText>
        </View>
      </View>
      <AppText style={textStyle(scale, 8, styles.matchSubline)}>
        Journée {conference.fixture.matchday} - {conference.fixture.divisionName}
      </AppText>
    </View>
  );
}

function MessagePanel({
  actionLabel,
  message,
  onAction,
  scale,
}: {
  actionLabel: string;
  message: string;
  onAction: () => void;
  scale: GameScale;
}) {
  return (
    <View style={[styles.panel, { borderRadius: scale.s(8), padding: scale.s(5) }]}>
      <AppText style={textStyle(scale, 10, styles.emptyText)}>{message}</AppText>
      <Pressable
        accessibilityLabel={actionLabel}
        accessibilityRole="button"
        onPress={onAction}
        style={({ pressed }) => [
          styles.primaryButton,
          { borderRadius: scale.s(6), minHeight: scale.s(31), paddingHorizontal: scale.s(7) },
          pressed && styles.pressed,
        ]}>
        <RefreshCw color="#FFFFFF" size={scale.s(14)} strokeWidth={2.5} />
        <AppText style={textStyle(scale, 8, styles.primaryButtonText)}>{actionLabel}</AppText>
      </Pressable>
    </View>
  );
}

function ResultStrip({ result, scale }: { result: MatchSimulationResult; scale: GameScale }) {
  return (
    <View style={[styles.resultStrip, { borderRadius: scale.s(7), gap: scale.s(2), padding: scale.s(6) }]}>
      <AppText style={textStyle(scale, 10, styles.resultTitle)}>Résultat {result.score.home} - {result.score.away}</AppText>
      <AppText style={textStyle(scale, 8, styles.resultText)}>
        Tirs cadrés {result.stats.home.shotsOnTarget}-{result.stats.away.shotsOnTarget} - xG {result.stats.home.xG}-{result.stats.away.xG}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  actionsRow: {
    flexDirection: 'row',
    flexShrink: 0,
    gap: 8,
    marginTop: 'auto',
  },
  answerInput: {
    backgroundColor: 'rgba(7,18,31,0.82)',
    borderColor: 'rgba(88,124,166,0.86)',
    borderRadius: 8,
    borderWidth: 1.5,
    color: '#F8FBFF',
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,10,20,0.46)',
  },
  background: {
    flex: 1,
  },
  content: {
    alignSelf: 'center',
    flex: 1,
    gap: 8,
    justifyContent: 'flex-start',
    width: '100%',
  },
  emptyText: {
    color: '#D6F6DE',
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 20,
    textAlign: 'center',
  },
  errorText: {
    color: '#FFB4B4',
    fontSize: 12,
    fontWeight: '800',
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  importanceText: {
    color: '#D6F6DE',
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  infoText: {
    color: '#D6F6DE',
    fontSize: 12,
    fontWeight: '800',
  },
  keyboardLayout: {
    flex: 1,
  },
  livePill: {
    alignItems: 'center',
    backgroundColor: 'rgba(6,18,30,0.76)',
    borderColor: 'rgba(141,255,26,0.38)',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  liveText: {
    color: '#8DFF1A',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  logoArea: {
    alignItems: 'center',
    flexShrink: 0,
    justifyContent: 'center',
  },
  logoFootball: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  logoMain: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 2,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { height: 2, width: 0 },
    textShadowRadius: 6,
  },
  logoTextBlock: {
    alignItems: 'center',
    position: 'absolute',
    right: '39%',
    top: 4,
  },
  logoYear: {
    color: '#8DFF1A',
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  matchHeader: {
    backgroundColor: 'rgba(9,32,52,0.76)',
    borderColor: 'rgba(141,255,26,0.22)',
    borderRadius: 8,
    borderWidth: 1,
    flexShrink: 0,
    gap: 5,
    padding: 8,
  },
  matchMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  matchSubline: {
    color: 'rgba(232,244,255,0.78)',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  panel: {
    backgroundColor: 'rgba(4,21,36,0.84)',
    borderColor: 'rgba(145,185,225,0.56)',
    borderWidth: 1,
    flex: 1,
    flexShrink: 1,
    gap: 10,
    minHeight: 0,
    padding: 10,
    shadowColor: '#081B2C',
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.44,
    shadowRadius: 16,
  },
  pageTitle: {
    color: '#EAF3FF',
    fontWeight: '900',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  pageTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  panelHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  panelTitle: {
    color: '#EAF3FF',
    fontWeight: '900',
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.99 }],
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#64C934',
    borderColor: '#99E36B',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  disabledButton: {
    opacity: 0.58,
  },
  publishedCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(101,209,58,0.13)',
    borderColor: 'rgba(141,255,26,0.34)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
  },
  publishedText: {
    color: '#D6F6DE',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 17,
  },
  publishedTextBlock: {
    flex: 1,
    gap: 3,
  },
  publishedTitle: {
    color: '#F7FAFF',
    fontSize: 14,
    fontWeight: '900',
  },
  questionCard: {
    backgroundColor: 'rgba(9,32,52,0.72)',
    borderColor: 'rgba(118,159,205,0.36)',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    gap: 7,
    minHeight: 0,
    overflow: 'hidden',
    padding: 10,
  },
  questionCardWide: {
    alignItems: 'stretch',
    flexDirection: 'row',
  },
  questionComposer: {
    flex: 1,
    gap: 8,
    minHeight: 0,
  },
  questionIndex: {
    color: '#8DFF1A',
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  questionPromptBlock: {
    flexShrink: 0,
    gap: 4,
  },
  questionPromptBlockWide: {
    flexBasis: '42%',
  },
  questionPromptScroll: {
    maxHeight: 72,
  },
  questionStep: {
    alignItems: 'center',
    backgroundColor: 'rgba(9,32,52,0.72)',
    borderColor: 'rgba(118,159,205,0.4)',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: 34,
  },
  questionStepActive: {
    backgroundColor: 'rgba(141,255,26,0.16)',
    borderColor: '#8DFF1A',
  },
  questionStepDone: {
    borderColor: 'rgba(141,255,26,0.72)',
  },
  questionStepText: {
    color: '#D6F6DE',
    fontSize: 12,
    fontWeight: '900',
  },
  questionStepTextActive: {
    color: '#FFFFFF',
  },
  questionSteps: {
    flexDirection: 'row',
    flexShrink: 0,
    gap: 6,
  },
  questionText: {
    color: '#F7FAFF',
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 18,
  },
  questionsContent: {
    gap: 8,
    paddingBottom: 2,
  },
  questionsScroll: {
    flexShrink: 1,
  },
  resultStrip: {
    backgroundColor: 'rgba(8,30,50,0.86)',
    borderColor: 'rgba(214,246,222,0.32)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 3,
    padding: 10,
  },
  resultText: {
    color: '#D6F6DE',
    fontSize: 12,
    fontWeight: '700',
  },
  resultTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  conferenceCrest: {
    backgroundColor: 'rgba(234,243,255,0.08)',
    borderColor: 'rgba(234,243,255,0.18)',
    borderRadius: 6,
    borderWidth: 1,
    flexShrink: 0,
  },
  conferenceTeam: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 5,
    minWidth: 0,
  },
  conferenceTeamAway: {
    flexDirection: 'row-reverse',
  },
  scoreText: {
    color: '#8DFF1A',
    fontSize: 21,
    fontWeight: '900',
    minWidth: 54,
    textAlign: 'center',
  },
  screen: {
    flex: 1,
  },
  secondaryButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.86)',
    borderColor: 'rgba(214,246,222,0.32)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 10,
  },
  secondaryButtonText: {
    color: '#D6F6DE',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  stageText: {
    color: '#8DFF1A',
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  teamName: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },
  title: {
    color: '#FFFFFF',
    flex: 1,
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'left',
  },
  titleLine: {
    backgroundColor: 'rgba(141,255,26,0.7)',
    height: 1,
  },
  versusRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
});
