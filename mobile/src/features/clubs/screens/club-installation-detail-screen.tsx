import { useLocalSearchParams } from 'expo-router';

import { GamePlaceholderScreen } from '@/shared/components/game-placeholder-screen';

type InstallationId = 'academy' | 'infirmary' | 'recruitment' | 'stadium' | 'training';

const installationTitles: Record<InstallationId, string> = {
  academy: 'Centre de formation',
  infirmary: 'Infirmerie',
  recruitment: 'Transfert et recrutement',
  stadium: 'Stade',
  training: "Centre d'entraînement",
};

export function ClubInstallationDetailScreen() {
  const params = useLocalSearchParams<{ installationId?: InstallationId }>();
  const title = params.installationId ? installationTitles[params.installationId] ?? 'Installation' : 'Installation';

  return (
    <GamePlaceholderScreen
      description="Les travaux, coûts et délais de cette installation seront affichés ici."
      eyebrow="Installation en cours"
      title={title}
    />
  );
}
