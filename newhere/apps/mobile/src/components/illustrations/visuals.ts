import type { Area } from '@newhere/config';
import type { ArticleCategory, Phase, Purpose, TaskCategory } from '@newhere/domain';
import {
  Baby,
  Briefcase,
  Compass,
  GraduationCap,
  HeartPulse,
  Home,
  IdCard,
  KeyRound,
  Landmark,
  Languages,
  Luggage,
  Plane,
  Rocket,
  School,
  ShoppingBasket,
  Siren,
  Sparkles,
  Sprout,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';

/** Every area/category has colour + icon + label – colour is never the only signal. */
export interface Visual {
  area: Area;
  icon: LucideIcon;
}

export const ARTICLE_CATEGORY_VISUAL: Record<ArticleCategory, Visual> = {
  authorities: { area: 'bureaucracy', icon: Landmark },
  residence: { area: 'bureaucracy', icon: IdCard },
  health: { area: 'health', icon: HeartPulse },
  housing: { area: 'housing', icon: KeyRound },
  finance: { area: 'finance', icon: Wallet },
  study: { area: 'education', icon: GraduationCap },
  work: { area: 'work', icon: Briefcase },
  family: { area: 'family', icon: Baby },
  everyday: { area: 'language', icon: ShoppingBasket },
  emergency: { area: 'emergency', icon: Siren },
};

export const TASK_CATEGORY_VISUAL: Record<TaskCategory, Visual> = {
  entry: { area: 'bureaucracy', icon: Plane },
  registration: { area: 'bureaucracy', icon: Landmark },
  residence: { area: 'bureaucracy', icon: IdCard },
  health: { area: 'health', icon: HeartPulse },
  finance: { area: 'finance', icon: Wallet },
  housing: { area: 'housing', icon: KeyRound },
  study: { area: 'education', icon: GraduationCap },
  work: { area: 'work', icon: Briefcase },
  family: { area: 'family', icon: Baby },
  everyday: { area: 'language', icon: ShoppingBasket },
  language: { area: 'language', icon: Languages },
  social: { area: 'community', icon: Users },
};

export const PURPOSE_VISUAL: Record<Purpose, Visual> = {
  study: { area: 'education', icon: GraduationCap },
  work: { area: 'work', icon: Briefcase },
  vocational_training: { area: 'housing', icon: Sprout },
  school: { area: 'education', icon: School },
  family_reunion: { area: 'family', icon: Users },
  self_employed: { area: 'ai', icon: Rocket },
  job_seeking: { area: 'bureaucracy', icon: Compass },
  other: { area: 'community', icon: Sparkles },
  unsure: { area: 'journey', icon: Compass },
};

export const PHASE_VISUAL: Record<Phase, Visual> = {
  before_arrival: { area: 'bureaucracy', icon: Luggage },
  first_days: { area: 'housing', icon: KeyRound },
  first_weeks: { area: 'education', icon: Landmark },
  building_life: { area: 'work', icon: Sprout },
  long_term: { area: 'journey', icon: Home },
};
