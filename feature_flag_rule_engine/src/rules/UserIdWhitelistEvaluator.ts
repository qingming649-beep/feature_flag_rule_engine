import { 
  UserIdWhitelistRule, 
  EvaluationContext, 
  RuleMatchResult 
} from '../types';
import { IRuleEvaluator } from '../core/interfaces';

export class UserIdWhitelistEvaluator implements IRuleEvaluator {
  evaluate(rule: UserIdWhitelistRule, context: EvaluationContext): RuleMatchResult {
    const { userId } = context;
    
    if (!userId) {
      return {
        rule,
        matched: false,
        error: 'UserId not provided in context'
      };
    }
    
    const matched = rule.userIds.includes(userId);
    
    return {
      rule,
      matched
    };
  }
}
