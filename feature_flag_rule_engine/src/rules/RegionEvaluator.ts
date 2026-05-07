import { 
  RegionRule, 
  EvaluationContext, 
  RuleMatchResult 
} from '../types';
import { IRuleEvaluator } from '../core/interfaces';

export class RegionEvaluator implements IRuleEvaluator {
  evaluate(rule: RegionRule, context: EvaluationContext): RuleMatchResult {
    const { region } = context;
    const operator = rule.operator || 'in';
    
    if (!region) {
      return {
        rule,
        matched: false,
        error: 'Region not provided in context'
      };
    }
    
    const isInList = rule.regions.includes(region);
    const matched = operator === 'in' ? isInList : !isInList;
    
    return {
      rule,
      matched
    };
  }
}
