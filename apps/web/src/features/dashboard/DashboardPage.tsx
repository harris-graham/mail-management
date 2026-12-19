import { fr } from '@/i18n/fr';
import { StatsSection } from './StatsSection';

export function DashboardPage() {
  return (
    <>
      <StatsSection
        entity="correspondence"
        title={fr.dashboard.correspondence}
        unit="correspondance"
        full
      />
      <StatsSection entity="consultation" title={fr.dashboard.consultation} unit="consultation" />
      <StatsSection entity="def" title={fr.dashboard.def} unit="DEF" />
    </>
  );
}
