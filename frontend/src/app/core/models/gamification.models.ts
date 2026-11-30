import type { components } from '../api/openapi';

export interface DailyMissionItem {
  id: string;
  missionKey: string;
  title: string;
  xp: number;
  conditionType: string;
  status: 'PENDING' | 'COMPLETED' | 'CLAIMED';
  progress: number;
  target: number;
  isClaimed: boolean;
}

export interface SkillSummaryItem {
  key?: string;
  skill?: string;
  label: string;
  score?: number | null;
  value?: number | null;
  color: string;
  isReference?: boolean;
}

export interface RecentSessionItem {
  id: string;
  type: 'COACH' | 'ROLEPLAY';
  topic: string;
  date: string;
  durationSeconds: number;
  durationDisplay: string;
  score: number | null;
}

export interface MotivationalCard {
  title: string;
  message: string;
  targetLevel: string;
  actionText: string;
  actionTarget: string;
}

export interface DashboardResponse {
  greeting: string;
  overallScore: number | null;
  xp?: number;
  totalXp: number;
  streak?: number;
  currentStreak: number;
  level: string;
  nextLevel?: string | null;
  todayMissions: DailyMissionItem[];
  missionsCompletedCount: number;
  missionsTotalCount: number;
  missionsProgressPct: number;
  skills: SkillSummaryItem[];
  recentSessions: RecentSessionItem[];
  motivationalCard: MotivationalCard;
}

export type ProgressSummaryResponse = components['schemas']['ProgressSummaryResponse'];
export type ProgressSkillItem = components['schemas']['SkillDetailItem'];
export type ProgressSkillsResponse = components['schemas']['ProgressSkillsResponse'];

export type ProgressHistoryItem = components['schemas']['SessionHistoryItem'];
export type ProgressHistoryResponse = components['schemas']['ProgressHistoryResponse'];

export interface LevelAdvancementCondition {
  type: string;
  label: string;
  target: number;
  current: number;
  met: boolean;
  unit: string;
}

export interface LevelAdvancementInfo {
  targetLevel: string | null;
  conditions: LevelAdvancementCondition[];
  allMet: boolean;
}

export interface GamificationSummaryResponse {
  xp?: number;
  totalXp: number;
  level?: string;
  currentLevel: string;
  currentStreak: number;
  bestStreak: number;
  badgesEarned?: number;
  badgesEarnedCount: number;
  badgesTotal?: number;
  badgesTotalCount: number;
  advancement: LevelAdvancementInfo;
}

export interface BadgeItem {
  id?: string;
  key: string;
  name: string;
  description: string;
  icon?: string;
  iconEmoji?: string;
  category?: string;
  criteriaType: string;
  target?: number;
  targetValue?: number;
  total?: number;
  earned: boolean;
  awardedAt?: string | null;
  earnedAt?: string | null;
  progress: number;
}

export interface XpHistoryItem {
  id: string;
  amount: number;
  ruleKey: string;
  sourceType: string;
  sourceId: string;
  createdAt: string;
  description?: string;
  sourceDisplay: string;
  category?: string;
  icon?: string;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  content?: string;
  message?: string;
  read?: boolean;
  isRead?: boolean;
  createdAt: string;
}

export interface PhonemeTroubleSpotItem {
  ipaPhoneme: string;
  attemptCount: number;
  errorCount: number;
  avgAccuracy: number;
}

export interface CefrSnapshotItem {
  sourceType: string;
  estimatedCefr: string;
  continuousScore: number;
  confidence: string;
  createdAt: string;
}

export interface AdaptiveRecommendationItem {
  kind: 'COACH' | 'SCENARIO';
  targetId: string;
  title: string;
  reasonVi: string;
  level: string;
}

export interface LearnerModelResponse {
  estimatedCefr: string;
  continuousScore: number;
  confidence: string;
  modelVersion: string;
  sessionCount: number;
  scriptedCount: number;
  unscriptedCount: number;
  avgResponseLatencyMs?: number | null;
  scriptedPronunciation?: number | null;
  unscriptedPronunciation?: number | null;
  rawDimensions: Record<string, number | null>;
  calibratedDimensions: Record<string, number | null>;
  limitingDimensions: string[];
  explanationVi: string;
  phonemeTroubleSpots: PhonemeTroubleSpotItem[];
  snapshots: CefrSnapshotItem[];
  recommendations: AdaptiveRecommendationItem[];
}
