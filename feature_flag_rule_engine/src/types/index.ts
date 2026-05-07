export type RuleType = 
  | 'user_id_whitelist' 
  | 'region' 
  | 'client_version' 
  | 'percentage' 
  | 'time_window' 
  | 'and' 
  | 'or';

export type ComparisonOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte';

export type SemanticVersion = string;

export interface BaseRule {
  type: RuleType;
  name?: string;
  description?: string;
}

export interface UserIdWhitelistRule extends BaseRule {
  type: 'user_id_whitelist';
  userIds: string[];
}

export interface RegionRule extends BaseRule {
  type: 'region';
  regions: string[];
  operator?: 'in' | 'not_in';
}

export interface ClientVersionRule extends BaseRule {
  type: 'client_version';
  operator: ComparisonOperator;
  version: SemanticVersion;
}

export interface PercentageRule extends BaseRule {
  type: 'percentage';
  percentage: number;
  salt?: string;
}

export interface TimeWindowRule extends BaseRule {
  type: 'time_window';
  startTime: string;
  endTime: string;
  timeZone?: string;
}

export interface AndRule extends BaseRule {
  type: 'and';
  rules: Rule[];
}

export interface OrRule extends BaseRule {
  type: 'or';
  rules: Rule[];
}

export type Rule = 
  | UserIdWhitelistRule 
  | RegionRule 
  | ClientVersionRule 
  | PercentageRule 
  | TimeWindowRule 
  | AndRule 
  | OrRule;

export interface FeatureFlag {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  rules: Rule[];
  defaultEnabled: boolean;
}

export interface EvaluationContext {
  userId?: string;
  region?: string;
  clientVersion?: SemanticVersion;
  currentTime?: Date;
  [key: string]: any;
}

export interface RuleMatchResult {
  rule: Rule;
  matched: boolean;
  children?: RuleMatchResult[];
  error?: string;
}

export interface FeatureFlagEvaluation {
  enabled: boolean;
  matchedRules: Rule[];
  matchDetails: RuleMatchResult[];
  flagId: string;
}
