import { router } from 'expo-router';
import { ChevronRight, Mic2, Newspaper, Radio, ShieldCheck, SkipForward } from 'lucide-react-native';
import { useState } from 'react';
import {
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/core/network/api-client';
import {
  submitElHeddafInterview,
  type ElHeddafInterviewInput,
} from '@/features/news/api/news-api';
import { AppText } from '@/shared/components/app-text';
import { useViewportLayout } from '@/shared/layout/orientation-layout';

const interviewBackground = require('../../../../assets/background.png');

const initialAnswers: ElHeddafInterviewInput = {
  ambition: '',
  identity: '',
  playStyle: '',
  promise: '',
  supporters: '',
};

const skippedAnswer = 'Le manager préfère garder cette réponse pour le vestiaire.';

const questions: Array<{
  key: keyof ElHeddafInterviewInput;
  label: string;
  prompt: string;
}> = [
  {
    key: 'identity',
    label: 'Identité du club',
    prompt: 'Quelle identité veux-tu donner à ce club ?',
  },
  {
    key: 'ambition',
    label: 'Ambition sportive',
    prompt: 'Quel objectif annonces-tu aux supporters pour cette saison ?',
  },
  {
    key: 'playStyle',
    label: 'Style de jeu',
    prompt: 'Quel football veux-tu installer sur le terrain ?',
  },
  {
    key: 'supporters',
    label: 'Message aux supporters',
    prompt: 'Que dis-tu au public avant le premier match ?',
  },
  {
    key: 'promise',
    label: 'Promesse du manager',
    prompt: 'Quelle promesse personnelle fais-tu aujourd’hui ?',
  },
];

export function ClubInterviewScreen() {
  const layout = useViewportLayout();
  const [answers, setAnswers] = useState(initialAnswers);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const currentQuestion = questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === questions.length - 1;
  const isCompactLandscape = layout.isLandscape;

  const updateAnswer = (key: keyof ElHeddafInterviewInput, value: string) => {
    setAnswers((current) => ({ ...current, [key]: value }));
    setErrorMessage(null);
  };

  const buildPublishAnswers = (source: ElHeddafInterviewInput): ElHeddafInterviewInput => ({
    ambition: source.ambition.trim() || skippedAnswer,
    identity: source.identity.trim() || skippedAnswer,
    playStyle: source.playStyle.trim() || skippedAnswer,
    promise: source.promise.trim() || skippedAnswer,
    supporters: source.supporters.trim() || skippedAnswer,
  });

  const submit = async (nextAnswers: ElHeddafInterviewInput) => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await submitElHeddafInterview(buildPublishAnswers(nextAnswers));
      router.replace('/(tabs)');
    } catch (error) {
      setErrorMessage(error instanceof ApiError ? error.message : "Publication de l'interview impossible.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const goNext = async () => {
    const answer = answers[currentQuestion.key].trim();
    if (answer.length < 2) {
      setErrorMessage('Réponds à la question ou ignore-la.');
      return;
    }

    const nextAnswers = {
      ...answers,
      [currentQuestion.key]: answer,
    };
    setAnswers(nextAnswers);
    setErrorMessage(null);

    if (!isLastQuestion) {
      setCurrentQuestionIndex((current) => current + 1);
      return;
    }

    await submit(nextAnswers);
  };

  const skipQuestion = async () => {
    const nextAnswers = {
      ...answers,
      [currentQuestion.key]: skippedAnswer,
    };
    setAnswers(nextAnswers);
    setErrorMessage(null);

    if (!isLastQuestion) {
      setCurrentQuestionIndex((current) => current + 1);
      return;
    }

    await submit(nextAnswers);
  };

  return (
    <ImageBackground
      testID="club-interview-background"
      resizeMode="cover"
      source={interviewBackground}
      style={styles.background}>
      <View style={styles.backdrop} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
        style={styles.keyboardLayout}
        testID="club-interview-keyboard-layout">
        <SafeAreaView style={styles.screen}>
          <View
            style={[
              styles.content,
              {
                maxWidth: isCompactLandscape ? 680 : layout.maxContentWidth,
                paddingHorizontal: isCompactLandscape ? 62 : layout.horizontalPadding,
                paddingVertical: isCompactLandscape ? 6 : 14,
              },
              isCompactLandscape && styles.contentLandscape,
            ]}>
            <View style={[styles.hero, isCompactLandscape && styles.heroCompact]}>
              <View style={[styles.livePill, isCompactLandscape && styles.livePillCompact]}>
                <Radio color="#8DFF1A" size={isCompactLandscape ? 10 : 14} strokeWidth={2.5} />
                <AppText style={styles.liveText}>El Heddaf TV</AppText>
              </View>
              <AppText style={[styles.title, isCompactLandscape && styles.titleCompact]}>Interview El Heddaf</AppText>
              <AppText style={[styles.subtitle, isCompactLandscape && styles.subtitleCompact]}>
                Conférence de présentation
              </AppText>
            </View>

            <View style={[styles.panel, isCompactLandscape && styles.panelLandscape]}>
              <View style={styles.panelHeader}>
                <View style={[styles.pressIcon, isCompactLandscape && styles.pressIconCompact]}>
                  <Mic2 color="#8DFF1A" size={isCompactLandscape ? 16 : 22} strokeWidth={2.6} />
                </View>
                <View style={styles.panelHeaderText}>
                  <AppText style={[styles.panelTitle, isCompactLandscape && styles.panelTitleCompact]}>
                    Questions des journalistes
                  </AppText>
                  <AppText
                    numberOfLines={1}
                    style={[styles.panelSubtitle, isCompactLandscape && styles.panelSubtitleCompact]}>
                    Tes réponses seront transformées en article visible par ta ligue.
                  </AppText>
                </View>
              </View>

              <View
                style={[styles.interviewStage, isCompactLandscape && styles.interviewStageLandscape]}
                testID="club-interview-stage">
                <View style={styles.stepHeader}>
                  <AppText style={styles.questionNumber}>Question {currentQuestionIndex + 1} sur {questions.length}</AppText>
                  <View style={styles.stepRail}>
                    {questions.map((question, index) => (
                      <View
                        key={question.key}
                        style={[
                          styles.stepDot,
                          index === currentQuestionIndex && styles.stepDotActive,
                          index < currentQuestionIndex && styles.stepDotDone,
                        ]}
                      />
                    ))}
                  </View>
                </View>
                <View
                  style={[styles.questionCard, isCompactLandscape && styles.questionCardLandscape]}
                  testID="club-interview-question-card">
                  <View style={styles.questionHeader}>
                    <AppText style={styles.questionLabel}>{currentQuestion.label}</AppText>
                  </View>
                  <AppText style={styles.questionPrompt}>{currentQuestion.prompt}</AppText>
                </View>
                <View
                  style={[styles.answerCard, isCompactLandscape && styles.answerCardLandscape]}
                  testID="club-interview-answer-card">
                  <TextInput
                    accessibilityLabel={currentQuestion.label}
                    multiline
                    onChangeText={(value) => updateAnswer(currentQuestion.key, value)}
                    placeholder="Réponse ouverte..."
                    placeholderTextColor="#88A998"
                    scrollEnabled
                    style={[styles.answerInput, isCompactLandscape && styles.answerInputLandscape]}
                    testID="club-interview-answer-input"
                    textAlignVertical="top"
                    value={answers[currentQuestion.key] === skippedAnswer ? '' : answers[currentQuestion.key]}
                  />
                </View>
                {errorMessage && <AppText style={styles.errorText}>{errorMessage}</AppText>}
              </View>

              <View style={[styles.actionsRow, isCompactLandscape && styles.actionsRowLandscape]}>
                <Pressable
                  accessibilityLabel="Ignorer la question"
                  accessibilityRole="button"
                  disabled={isSubmitting}
                  onPress={skipQuestion}
                  style={({ pressed }) => [styles.skipButton, isCompactLandscape && styles.actionButtonCompact, pressed && styles.pressed]}>
                  <SkipForward color="#D6F6DE" size={isCompactLandscape ? 13 : 16} strokeWidth={2.5} />
                  <AppText style={styles.skipText}>Ignorer</AppText>
                </Pressable>
                <Pressable
                  accessibilityLabel={isLastQuestion ? "Publier l'article" : 'Suivant'}
                  accessibilityRole="button"
                  disabled={isSubmitting}
                  onPress={goNext}
                  style={({ pressed }) => [styles.submitButton, isCompactLandscape && styles.actionButtonCompact, pressed && styles.pressed]}>
                  <Newspaper color="#FFFFFF" size={isCompactLandscape ? 14 : 18} strokeWidth={2.5} />
                  <AppText style={styles.submitText}>
                    {isSubmitting ? 'Publication...' : isLastQuestion ? "Publier l'article" : 'Suivant'}
                  </AppText>
                  <ChevronRight color="#FFFFFF" size={isCompactLandscape ? 16 : 20} strokeWidth={2.7} />
                </Pressable>
              </View>
            </View>

            <View style={[styles.footerNote, isCompactLandscape && styles.footerNoteCompact]}>
              <ShieldCheck color="#8DFF1A" size={15} strokeWidth={2.5} />
              <AppText style={styles.footerText}>Diffusion automatique dans l'actualité de ta division</AppText>
            </View>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  actionButtonCompact: {
    minHeight: 34,
    paddingHorizontal: 10,
  },
  actionsRowLandscape: {
    gap: 6,
    marginTop: 8,
  },
  answerInput: {
    backgroundColor: 'rgba(7,18,31,0.78)',
    color: '#F8FBFF',
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    minHeight: 104,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  answerInputLandscape: {
    flex: 0,
    fontSize: 12,
    height: 14,
    minHeight: 94,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  answerCard: {
    borderColor: 'rgba(88,124,166,0.86)',
    borderRadius: 8,
    borderWidth: 1.5,
    flex: 1,
    minHeight: 116,
    overflow: 'hidden',
  },
  answerCardLandscape: {
    flex: 0,
    height: 96,
    minHeight: 96,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 0,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,10,20,0.42)',
  },
  background: {
    flex: 1,
  },
  content: {
    alignSelf: 'center',
    flex: 1,
    gap: 10,
    justifyContent: 'center',
    width: '100%',
  },
  contentLandscape: {
    gap: 5,
    justifyContent: 'flex-start',
  },
  errorText: {
    color: '#FFB4B4',
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 16,
  },
  footerNote: {
    alignItems: 'center',
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  footerText: {
    color: '#D6F6DE',
    fontSize: 11,
    fontWeight: '800',
  },
  footerNoteCompact: {
    display: 'none',
  },
  hero: {
    alignItems: 'center',
    gap: 4,
  },
  heroCompact: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 28,
  },
  interviewStage: {
    flexShrink: 1,
    gap: 8,
    minHeight: 250,
  },
  interviewStageLandscape: {
    flexShrink: 1,
    gap: 5,
    minHeight: 0,
  },
  keyboardLayout: {
    flex: 1,
  },
  livePill: {
    alignItems: 'center',
    backgroundColor: 'rgba(6,18,30,0.74)',
    borderColor: 'rgba(141,255,26,0.38)',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  livePillCompact: {
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  liveText: {
    color: '#8DFF1A',
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  panel: {
    backgroundColor: 'rgba(6,18,30,0.92)',
    borderColor: 'rgba(118,159,205,0.5)',
    borderRadius: 8,
    borderWidth: 1.5,
    flex: 1,
    flexShrink: 1,
    gap: 10,
    minHeight: 0,
    padding: 10,
  },
  panelLandscape: {
    flex: 0,
    gap: 6,
    height: 304,
    padding: 8,
  },
  panelHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  panelHeaderText: {
    flex: 1,
    gap: 2,
  },
  panelSubtitle: {
    color: 'rgba(232,244,255,0.78)',
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 15,
  },
  panelSubtitleCompact: {
    fontSize: 9,
    lineHeight: 12,
  },
  panelTitle: {
    color: '#F7FAFF',
    fontSize: 16,
    fontWeight: '900',
  },
  panelTitleCompact: {
    fontSize: 13,
  },
  pressIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(101,209,58,0.13)',
    borderColor: 'rgba(141,255,26,0.38)',
    borderRadius: 8,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  pressIconCompact: {
    borderRadius: 7,
    height: 30,
    width: 30,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.99 }],
  },
  questionCard: {
    backgroundColor: 'rgba(9,32,52,0.76)',
    borderColor: 'rgba(141,255,26,0.24)',
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
    padding: 10,
  },
  questionCardLandscape: {
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  questionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  questionLabel: {
    color: '#F4F8FF',
    flex: 1,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  questionNumber: {
    color: '#8DFF1A',
    fontSize: 12,
    fontWeight: '900',
  },
  questionPrompt: {
    color: 'rgba(232,244,255,0.82)',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 16,
  },
  screen: {
    flex: 1,
  },
  skipButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(8,30,50,0.86)',
    borderColor: 'rgba(214,246,222,0.32)',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    minHeight: 42,
    paddingHorizontal: 12,
  },
  skipText: {
    color: '#D6F6DE',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  stepDot: {
    backgroundColor: 'rgba(175,199,216,0.26)',
    borderRadius: 999,
    flex: 1,
    height: 5,
  },
  stepDotActive: {
    backgroundColor: '#8DFF1A',
  },
  stepDotDone: {
    backgroundColor: 'rgba(141,255,26,0.58)',
  },
  stepHeader: {
    gap: 7,
  },
  stepRail: {
    flexDirection: 'row',
    gap: 5,
  },
  submitButton: {
    alignItems: 'center',
    backgroundColor: '#64C934',
    borderColor: '#99E36B',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 42,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  subtitle: {
    color: '#D6F6DE',
    fontSize: 13,
    fontWeight: '800',
  },
  subtitleCompact: {
    display: 'none',
    fontSize: 10,
    lineHeight: 12,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
  },
  titleCompact: {
    fontSize: 17,
    lineHeight: 20,
  },
});
