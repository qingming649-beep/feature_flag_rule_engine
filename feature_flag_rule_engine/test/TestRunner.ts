export interface TestCase {
  name: string;
  run: () => void;
}

export interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  details?: any;
}

export class TestRunner {
  private testCases: TestCase[] = [];
  private results: TestResult[] = [];
  
  register(name: string, run: () => void): void {
    this.testCases.push({ name, run });
  }
  
  assertEqual(actual: any, expected: any, message?: string): void {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(
        `${message || 'Assertion failed'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
      );
    }
  }
  
  assertTrue(value: boolean, message?: string): void {
    if (!value) {
      throw new Error(message || 'Assertion failed: expected true');
    }
  }
  
  assertFalse(value: boolean, message?: string): void {
    if (value) {
      throw new Error(message || 'Assertion failed: expected false');
    }
  }
  
  run(): { passed: number; failed: number; results: TestResult[] } {
    let passed = 0;
    let failed = 0;
    this.results = [];
    
    console.log('\n' + '='.repeat(80));
    console.log('开始运行测试');
    console.log('='.repeat(80));
    
    for (const testCase of this.testCases) {
      try {
        testCase.run();
        this.results.push({ name: testCase.name, passed: true });
        passed++;
        console.log(`✅ PASS: ${testCase.name}`);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        this.results.push({ name: testCase.name, passed: false, error: errorMessage });
        failed++;
        console.log(`❌ FAIL: ${testCase.name}`);
        console.log(`   错误: ${errorMessage}`);
      }
    }
    
    console.log('\n' + '='.repeat(80));
    console.log(`测试完成: ${passed} 通过, ${failed} 失败`);
    console.log('='.repeat(80));
    
    return { passed, failed, results: this.results };
  }
}
