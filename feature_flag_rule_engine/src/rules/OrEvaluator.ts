import { 
  OrRule, 
  EvaluationContext, 
  RuleMatchResult,
  Rule
} from '../types';
import { IRuleEvaluator, IRuleRegistry } from '../core/interfaces';

export class OrEvaluator implements IRuleEvaluator {
  private ruleRegistry: IRuleRegistry;
  
  constructor(ruleRegistry: IRuleRegistry) {
    this.ruleRegistry = ruleRegistry;
  }
  
  evaluate(rule: OrRule, context: EvaluationContext): RuleMatchResult {
    const childResults: RuleMatchResult[] = [];
    let anyMatched = false;
    
    for (const childRule of rule.rules) {
      const evaluator = this.ruleRegistry.getEvaluator(childRule.type);
      
      if (!evaluator) {
        childResults.push({
          rule: childRule,
          matched: false,
          error: `No evaluator found for rule type: ${childRule.type}`
        });
        continue;
      }
      
      const result = evaluator.evaluate(childRule, context);
      childResults.push(result);
      
      if (result.matched) {
        anyMatched = true;
      }
    }
    
    return {
      rule,
      matched: anyMatched,
      children: childResults
    };
  }
}
