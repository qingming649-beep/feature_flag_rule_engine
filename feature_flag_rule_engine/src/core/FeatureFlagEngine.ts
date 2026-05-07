import { 
  FeatureFlag, 
  EvaluationContext, 
  FeatureFlagEvaluation,
  Rule,
  RuleMatchResult
} from '../types';
import { IFeatureFlagEngine, IRuleRegistry, IRuleEvaluator } from '../core/interfaces';

export class FeatureFlagEngine implements IFeatureFlagEngine {
  private ruleRegistry: IRuleRegistry;
  
  constructor(ruleRegistry: IRuleRegistry) {
    this.ruleRegistry = ruleRegistry;
  }
  
  evaluate(flag: FeatureFlag, context: EvaluationContext): FeatureFlagEvaluation {
    if (!flag.enabled) {
      return {
        enabled: false,
        matchedRules: [],
        matchDetails: [],
        flagId: flag.id
      };
    }
    
    if (flag.rules.length === 0) {
      return {
        enabled: flag.defaultEnabled,
        matchedRules: [],
        matchDetails: [],
        flagId: flag.id
      };
    }
    
    const matchDetails: RuleMatchResult[] = [];
    const matchedRules: Rule[] = [];
    let overallEnabled = false;
    
    for (const rule of flag.rules) {
      const result = this.evaluateRule(rule, context);
      matchDetails.push(result);
      
      if (result.matched) {
        matchedRules.push(rule);
        overallEnabled = true;
      }
    }
    
    const finalEnabled = matchedRules.length > 0 ? true : flag.defaultEnabled;
    
    return {
      enabled: finalEnabled,
      matchedRules,
      matchDetails,
      flagId: flag.id
    };
  }
  
  private evaluateRule(rule: Rule, context: EvaluationContext): RuleMatchResult {
    const evaluator = this.ruleRegistry.getEvaluator(rule.type);
    
    if (!evaluator) {
      return {
        rule,
        matched: false,
        error: `No evaluator found for rule type: ${rule.type}`
      };
    }
    
    return evaluator.evaluate(rule, context);
  }
}
