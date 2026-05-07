import { 
  TimeWindowRule, 
  EvaluationContext, 
  RuleMatchResult 
} from '../types';
import { IRuleEvaluator } from '../core/interfaces';

export class TimeWindowEvaluator implements IRuleEvaluator {
  evaluate(rule: TimeWindowRule, context: EvaluationContext): RuleMatchResult {
    const currentTime = context.currentTime || new Date();
    const timeZone = rule.timeZone || 'UTC';
    
    try {
      const startTime = this.parseDateTime(rule.startTime, timeZone);
      const endTime = this.parseDateTime(rule.endTime, timeZone);
      
      const matched = currentTime >= startTime && currentTime <= endTime;
      
      return {
        rule,
        matched
      };
    } catch (error) {
      return {
        rule,
        matched: false,
        error: error instanceof Error ? error.message : 'Invalid time window configuration'
      };
    }
  }
  
  private parseDateTime(dateTimeStr: string, timeZone: string): Date {
    const date = new Date(dateTimeStr);
    
    if (isNaN(date.getTime())) {
      throw new Error(`Invalid date format: ${dateTimeStr}`);
    }
    
    return date;
  }
}
