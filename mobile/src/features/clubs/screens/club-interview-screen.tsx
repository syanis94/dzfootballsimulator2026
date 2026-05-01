import { router } from 'expo-router';
import { ChevronRight, Mic2, Newspaper, Radio, ShieldCheck, SkipForward } from 'lucide-react-native';
import { useState } from 'react';
import {
  ImageBackground,
  Pressable,
  ScrollView,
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
  const [answers, setAnswers] = useState(initialAnswers);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const currentQuestion = questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === questions.length - 1;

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
      <SafeAreaView style={styles.screen}>
        <View style={styles.content}>
          <View style={styles.hero}>
            <View style={styles.livePill}>
              <Radio color="#8DFF1A" size={14} strokeWidth={2.5} />
              <AppText style={styles.liveText}>El Heddaf TV</AppText>
            </View>
            <AppText style={styles.title}>Interview El Heddaf</AppText>
            <AppText style={styles.subtitle}>Conférence de présentation</AppText>
          </View>

          <View style={styles.panel}>
            <View style={styles.panelHeader}>
              <View style={styles.pressIcon}>
                <Mic2 color="#8DFF1A" size={22} strokeWidth={2.6} />
              </View>
              <View style={styles.panelHeaderText}>
                <AppText style={styles.panelTitle}>Questions des journalistes</AppText>
                <AppText style={styles.panelSubtitle}>
                  Tes réponses seront transformées en article visible par ta ligue.
                </AppText>
              </View>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={styles.questionsScroll}
              contentContainerStyle={styles.questionsContent}>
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
              <View style={styles.questionBlock}>
                <View style={styles.questionHeader}>
                  <AppText style={styles.questionLabel}>{currentQuestion.label}</AppText>
                </View>
                <AppText style={styles.questionPrompt}>{currentQuestion.prompt}</AppText>
                <TextInput
                  accessibilityLabel={currentQuestion.label}
                  multiline
                  onChangeText={(value) => updateAnswer(currentQuestion.key, value)}
                  placeholder="Réponse ouverte..."
                  placeholderTextColor="#88A998"
                  style={styles.answerInput}
                  textAlignVertical="top"
                  value={answers[currentQuestion.key] === skippedAnswer ? '' : answers[currentQuestion.key]}
                />
              </View>
              {errorMessage && <AppText style={styles.errorText}>{errorMessage}</AppText>}
            </ScrollView>

            <View style={styles.actionsRow}>
              <Pressable
                accessibilityLabel="Ignorer la question"
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={skipQuestion}
                style={({ pressed }) => [styles.skipButton, pressed && styles.pressed]}>
                <SkipForward color="#D6F6DE" size={16} strokeWidth={2.5} />
                <AppText style={styles.skipText}>Ignorer</AppText>
              </Pressable>
              <Pressable
                accessibilityLabel={isLastQuestion ? "Publier l'article" : 'Suivant'}
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={goNext}
                style={({ pressed }) => [styles.submitButton, pressed && styles.pressed]}>
                <Newspaper color="#FFFFFF" size={18} strokeWidth={2.5} />
                <AppText style={styles.submitText}>
                  {isSubmitting ? 'Publication...' : isLastQuestion ? "Publier l'article" : 'Suivant'}
                </AppText>
                <ChevronRight color="#FFFFFF" size={20} strokeWidth={2.7} />
              </Pressable>
            </View>
          </View>

          <View style={styles.footerNote}>
            <ShieldCheck color="#8DFF1A" size={15} strokeWidth={2.5} />
            <AppText style={styles.footerText}>Diffusion automatique dans l'actualité de ta division</AppText>
          </View>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  answerInput: {
    backgroundColor: 'rgba(7,18,31,0.78)',
    borderColor: 'rgba(88,124,166,0.86)',
    borderRadius: 8,
    borderWidth: 1.5,
    color: '#F8FBFF',
    fontSize: 13,
    fontWeight: '700',
    minHeight: 62,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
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
    maxWidth: 520,
    padding: 14,
    width: '100%',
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
  hero: {
    alignItems: 'center',
    gap: 4,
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
    flexShrink: 1,
    gap: 10,
    maxHeight: '82%',
    padding: 10,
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
  panelTitle: {
    color: '#F7FAFF',
    fontSize: 16,
    fontWeight: '900',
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
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.99 }],
  },
  questionBlock: {
    gap: 6,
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
  questionsContent: {
    gap: 10,
    paddingBottom: 2,
  },
  questionsScroll: {
    flexShrink: 1,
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
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
  },
});
