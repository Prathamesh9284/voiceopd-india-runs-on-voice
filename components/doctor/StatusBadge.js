import { Badge } from '@/components/ui/badge';
import { t } from '@/lib/i18n';

// Draft needs the doctor's attention; approved/sent are settled, so they stay quiet.
const VARIANT = { draft: 'outline', approved: 'default', sent: 'secondary' };

export default function StatusBadge({ status }) {
  return <Badge variant={VARIANT[status]}>{t('en', `status.${status}`)}</Badge>;
}
