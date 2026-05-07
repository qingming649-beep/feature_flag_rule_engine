import { 
  PercentageRule, 
  EvaluationContext, 
  RuleMatchResult 
} from '../types';
import { IRuleEvaluator } from '../core/interfaces';

export class PercentageEvaluator implements IRuleEvaluator {
  evaluate(rule: PercentageRule, context: EvaluationContext): RuleMatchResult {
    const { userId } = context;
    
    if (!userId) {
      return {
        rule,
        matched: false,
        error: 'UserId not provided in context for percentage rule'
      };
    }
    
    if (rule.percentage < 0 || rule.percentage > 100) {
      return {
        rule,
        matched: false,
        error: `Invalid percentage: ${rule.percentage}, must be between 0 and 100`
      };
    }
    
    if (rule.percentage === 100) {
      return {
        rule,
        matched: true
      };
    }
    
    if (rule.percentage === 0) {
      return {
        rule,
        matched: false
      };
    }
    
    const salt = rule.salt || '';
    const hashValue = this.calculateHash(userId, salt);
    const normalizedHash = hashValue % 100;
    const matched = normalizedHash < rule.percentage;
    
    return {
      rule,
      matched
    };
  }
  
  private calculateHash(value: string, salt: string): number {
    const combined = salt + value;
    let hash = 0;
    
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    
    return Math.abs(hash);
  }
}
