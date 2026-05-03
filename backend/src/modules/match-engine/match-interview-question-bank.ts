import type {
  MatchImportance,
  MatchInterviewFixtureContext,
  MatchInterviewQuestion,
  MatchInterviewStage,
  MatchInterviewTopic,
} from './match-interview.types.js';

type QuestionTemplate = {
  id: string;
  render: (fixture: MatchInterviewFixtureContext, importance: MatchImportance) => string;
  stage: MatchInterviewStage;
  topic: MatchInterviewTopic;
};

type SelectionInput = {
  fixture: MatchInterviewFixtureContext;
  importance: MatchImportance;
  stage: MatchInterviewStage;
};

const preQuestionPatterns = [
  ['OWN_TEAM', 'Votre groupe de {managerClub} semble attendu au tournant. Quel message avez-vous donné au vestiaire ?'],
  ['OWN_TEAM', '{managerClub} arrive avec quelle priorité collective avant ce rendez-vous ?'],
  ['OWN_TEAM', 'Quelle identité voulez-vous voir chez {managerClub} dès le coup d’envoi ?'],
  ['OWN_TEAM', 'Votre équipe doit-elle surtout imposer son rythme ou gérer les temps faibles ?'],
  ['OWN_TEAM', 'Quel secteur de {managerClub} doit faire la différence aujourd’hui ?'],
  ['TACTICS', 'Face à {opponentClub}, quel détail tactique peut peser lourd ?'],
  ['TACTICS', 'On parle beaucoup du pressing. Quelle intensité attendez-vous contre {opponentClub} ?'],
  ['TACTICS', 'Le match peut-il se jouer sur la transition ou sur la possession ?'],
  ['TACTICS', 'Votre plan prévoit-il de contrôler le ballon ou de piquer vite dans le dos adverse ?'],
  ['TACTICS', 'Quel équilibre cherchez-vous entre prudence et ambition ?'],
  ['OPPONENT', '{opponentClub} reste un adversaire délicat. Qu’est-ce qui vous inquiète le plus ?'],
  ['OPPONENT', 'Comment jugez-vous la dynamique de {opponentClub} avant ce match ?'],
  ['OPPONENT', 'Quelle qualité de {opponentClub} faut-il absolument neutraliser ?'],
  ['OPPONENT', 'Avez-vous préparé un plan spécial pour casser le rythme de {opponentClub} ?'],
  ['OPPONENT', 'Où situez-vous la principale menace adverse ?'],
  ['OWN_PLAYER', '{ownPlayer} est très attendu. Quel rôle doit-il jouer dans votre plan ?'],
  ['OWN_PLAYER', 'Comptez-vous sur {ownPlayer} pour donner le ton techniquement ?'],
  ['OWN_PLAYER', 'Quel joueur de {managerClub} peut porter l’équipe dans les moments chauds ?'],
  ['OWN_PLAYER', 'Comment protégez-vous vos cadres de la pression médiatique ?'],
  ['OWN_PLAYER', 'Un jeune ou un cadre peut-il devenir le symbole du match ?'],
  ['OPPONENT_PLAYER', '{opponentPlayer} attire l’attention. Comment limiter son influence ?'],
  ['OPPONENT_PLAYER', 'La surveillance de {opponentPlayer} sera-t-elle une clé du match ?'],
  ['OPPONENT_PLAYER', 'Quel duel individuel contre {opponentClub} peut faire basculer la rencontre ?'],
  ['OPPONENT_PLAYER', 'Faut-il défendre collectivement sur le meilleur joueur adverse ?'],
  ['OPPONENT_PLAYER', 'Quel joueur de {opponentClub} impose le plus de respect dans votre analyse ?'],
  ['IMPORTANCE', 'Ce match est classé {importanceLabel}. Est-ce une pression ou une opportunité ?'],
  ['IMPORTANCE', 'Avec {importanceReasons}, sentez-vous un poids particulier autour de cette affiche ?'],
  ['IMPORTANCE', 'La position au classement change-t-elle votre discours avant {homeClub} - {awayClub} ?'],
  ['IMPORTANCE', 'Est-ce un match à gagner absolument ou un match à ne pas perdre ?'],
  ['IMPORTANCE', 'À ce stade de la saison, quel résultat serait vraiment satisfaisant ?'],
] as const satisfies ReadonlyArray<readonly [MatchInterviewTopic, string]>;

const postQuestionPatterns = [
  ['RESULT', 'Après {homeClub} {scoreLine} {awayClub}, quel est votre premier sentiment ?'],
  ['RESULT', 'Quel moment résume le mieux cette rencontre selon vous ?'],
  ['RESULT', 'Le score reflète-t-il vraiment le contenu du match ?'],
  ['RESULT', 'Qu’avez-vous dit aux joueurs juste après le coup de sifflet final ?'],
  ['RESULT', 'Cette soirée vous laisse-t-elle plus de satisfaction ou de frustration ?'],
  ['OWN_TEAM', 'Qu’avez-vous aimé dans le comportement de {managerClub} ?'],
  ['OWN_TEAM', 'Où votre équipe doit-elle progresser après ce match ?'],
  ['OWN_TEAM', 'Votre groupe a-t-il répondu mentalement aux exigences du jour ?'],
  ['OWN_TEAM', 'Quel enseignement collectif retenez-vous pour la prochaine journée ?'],
  ['OWN_TEAM', 'Avez-vous vu l’identité que vous demandez depuis le début ?'],
  ['TACTICS', 'Votre plan de jeu a-t-il fonctionné comme prévu ?'],
  ['TACTICS', 'Quelle correction tactique a changé le rythme de la rencontre ?'],
  ['TACTICS', 'Le milieu de terrain a-t-il contrôlé assez de séquences ?'],
  ['TACTICS', 'Votre équipe a-t-elle bien géré les transitions adverses ?'],
  ['TACTICS', 'Referiez-vous les mêmes choix tactiques si le match recommençait ?'],
  ['OPPONENT', 'Que retenez-vous de la prestation de {opponentClub} ?'],
  ['OPPONENT', '{opponentClub} vous a-t-il surpris dans son approche ?'],
  ['OPPONENT', 'Quel mérite accordez-vous à l’adversaire ce soir ?'],
  ['OPPONENT', 'Le rapport de force contre {opponentClub} a-t-il confirmé votre analyse ?'],
  ['OPPONENT', 'Quel problème l’adversaire vous a-t-il posé le plus longtemps ?'],
  ['OWN_PLAYER', '{ownPlayer} a beaucoup été cité. Comment jugez-vous son match ?'],
  ['OWN_PLAYER', 'Un joueur de {managerClub} mérite-t-il une mention spéciale ?'],
  ['OWN_PLAYER', 'Votre vestiaire a-t-il trouvé un leader sur cette rencontre ?'],
  ['OWN_PLAYER', 'Comment analysez-vous l’impact de vos cadres ?'],
  ['OWN_PLAYER', 'Quel joueur a le plus respecté les consignes ?'],
  ['OPPONENT_PLAYER', '{opponentPlayer} a pesé dans les débats. Comment l’avez-vous vécu ?'],
  ['OPPONENT_PLAYER', 'Quel joueur adverse vous a posé le plus de difficultés ?'],
  ['OPPONENT_PLAYER', 'Le duel face à {opponentPlayer} était-il prévu comme une clé ?'],
  ['OPPONENT_PLAYER', 'Avez-vous réussi à limiter les individualités de {opponentClub} ?'],
  ['OPPONENT_PLAYER', 'Quel adversaire a forcé votre équipe à s’adapter ?'],
] as const satisfies ReadonlyArray<readonly [MatchInterviewTopic, string]>;

const angles = [
  'pression',
  'confiance',
  'vestiaire',
  'supporters',
  'classement',
  'rythme',
  'discipline',
  'efficacité',
  'duels',
  'mental',
] as const;

export const MATCH_PRE_QUESTION_BANK = buildQuestionBank('PRE_MATCH', preQuestionPatterns);
export const MATCH_POST_QUESTION_BANK = buildQuestionBank('POST_MATCH', postQuestionPatterns);

export function selectMatchInterviewQuestions(input: SelectionInput): MatchInterviewQuestion[] {
  const bank = input.stage === 'PRE_MATCH' ? MATCH_PRE_QUESTION_BANK : MATCH_POST_QUESTION_BANK;
  const scored = bank
    .map((question) => ({
      question,
      score:
        getTopicWeight(question.topic, input) * 1000 +
        (stableHash(`${input.fixture.id}:${input.stage}:${question.id}`) % 1000),
    }))
    .sort((left, right) => right.score - left.score);
  const selected: QuestionTemplate[] = [];
  const selectedTopics = new Set<MatchInterviewTopic>();

  for (const item of scored) {
    if (selected.length >= 3) {
      break;
    }
    if (selectedTopics.has(item.question.topic)) {
      continue;
    }
    selected.push(item.question);
    selectedTopics.add(item.question.topic);
  }

  for (const item of scored) {
    if (selected.length >= 3) {
      break;
    }
    if (!selected.some((question) => question.id === item.question.id)) {
      selected.push(item.question);
    }
  }

  return selected.map((question) => ({
    id: question.id,
    prompt: question.render(input.fixture, input.importance),
    stage: question.stage,
    topic: question.topic,
  }));
}

export function calculateMatchImportance(fixture: MatchInterviewFixtureContext): MatchImportance {
  const reasons: string[] = [];
  let score = 0;

  if (fixture.matchday >= 22) {
    score += 2;
    reasons.push('dernières journées');
  }
  if (isTopTable(fixture.managerStandingPosition) && isTopTable(fixture.opponentStandingPosition)) {
    score += 3;
    reasons.push('course au titre');
  }
  if (isBottomTable(fixture.managerStandingPosition) || isBottomTable(fixture.opponentStandingPosition)) {
    score += 2;
    reasons.push('pression du maintien');
  }
  if (
    fixture.managerStandingPosition !== null &&
    fixture.opponentStandingPosition !== null &&
    Math.abs(fixture.managerStandingPosition - fixture.opponentStandingPosition) <= 2
  ) {
    score += 1;
    reasons.push('duel direct');
  }
  if (Math.abs(fixture.homeTeamOverall - fixture.awayTeamOverall) >= 8) {
    score += 1;
    reasons.push('écart de niveau');
  }

  if (score >= 4) {
    return {
      label: 'match majeur',
      level: 'HIGH',
      reasons,
    };
  }

  if (score === 0) {
    return {
      label: 'match de championnat',
      level: 'LOW',
      reasons: ['continuité de la saison'],
    };
  }

  return {
    label: 'match important',
    level: 'NORMAL',
    reasons,
  };
}

function buildQuestionBank(
  stage: MatchInterviewStage,
  patterns: ReadonlyArray<readonly [MatchInterviewTopic, string]>,
) {
  return patterns.flatMap(([topic, pattern], patternIndex) =>
    angles.map((angle, angleIndex): QuestionTemplate => ({
      id: `${stage.toLowerCase()}-${topic.toLowerCase()}-${patternIndex + 1}-${angleIndex + 1}`,
      render: (fixture, importance) => renderQuestion(pattern, fixture, importance, angle),
      stage,
      topic,
    })),
  );
}

function renderQuestion(
  pattern: string,
  fixture: MatchInterviewFixtureContext,
  importance: MatchImportance,
  angle: string,
) {
  return pattern
    .replaceAll('Votre équipe', fixture.managerClubName)
    .replaceAll('{managerClub}', fixture.managerClubName)
    .replaceAll('{opponentClub}', fixture.opponentClubName)
    .replaceAll('{homeClub}', fixture.homeClubName)
    .replaceAll('{awayClub}', fixture.awayClubName)
    .replaceAll('{importanceLabel}', importance.label)
    .replaceAll('{importanceReasons}', importance.reasons.join(', '))
    .replaceAll('{ownPlayer}', getFeaturedPlayer(fixture.ownPlayers))
    .replaceAll('{opponentPlayer}', getFeaturedPlayer(fixture.opponentPlayers))
    .replaceAll('{scoreLine}', formatScoreLine(fixture))
    .replace(/\?$/, `, notamment sur ${angle} ?`);
}

function getTopicWeight(topic: MatchInterviewTopic, input: SelectionInput) {
  if (input.importance.level === 'HIGH' && topic === 'IMPORTANCE') return 6;
  if (input.stage === 'POST_MATCH' && topic === 'RESULT') return 6;
  if (topic === 'OWN_TEAM') return 5;
  if (topic === 'OPPONENT') return 4;
  if (topic === 'OWN_PLAYER' || topic === 'OPPONENT_PLAYER') return 3;
  if (topic === 'TACTICS') return 2;
  return 1;
}

function getFeaturedPlayer(players: MatchInterviewFixtureContext['ownPlayers']) {
  return players.slice().sort((left, right) => right.overall - left.overall)[0]?.name ?? 'un joueur clé';
}

function formatScoreLine(fixture: MatchInterviewFixtureContext) {
  if (fixture.homeScore === null || fixture.awayScore === null) {
    return '-';
  }

  return `${fixture.homeScore}-${fixture.awayScore}`;
}

function isTopTable(position: number | null) {
  return position !== null && position <= 3;
}

function isBottomTable(position: number | null) {
  return position !== null && position >= 12;
}

function stableHash(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
