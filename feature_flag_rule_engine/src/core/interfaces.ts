import { 
  Rule, 
  EvaluationContext, 
  RuleMatchResult, 
  FeatureFlag, 
  FeatureFlagEvaluation 
} from '../types';

export interface IRuleEvaluator {
  evaluate(rule: Rule, context: EvaluationContext): RuleMatchResult;
}

export interface IRuleRegistry {
  getEvaluator(type: string): IRuleEvaluator | undefined;
  register(type: string, evaluator: IRuleEvaluator): void;
}

export interface IFeatureFlagEngine {
  evaluate(flag: FeatureFlag, context: EvaluationContext): FeatureFlagEvaluation;
}
