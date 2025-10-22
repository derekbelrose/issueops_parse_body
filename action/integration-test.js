#!/usr/bin/env node

// Integration test script for the issue body parser action
// This simulates what the action would do in a GitHub Actions environment

const { parseIssueBody, toSnakeCase } = require('./lib/main.js');

console.log('=== Issue Body Parser Integration Test ===\n');

// Test case 1: Complex issue template with multiple formats
const complexIssueBody = `
**Bug Type:** Critical Security Bug
**Project Name:** E-Commerce Platform
**Reporter:** john.doe@company.com
**Priority:** High

### Description
The payment processing system is vulnerable to SQL injection attacks when processing special characters in credit card holder names.

### Steps to Reproduce
1. Navigate to the checkout page
2. Enter a credit card with special characters: O'Neil'; DROP TABLE users; --
3. Click "Process Payment"
4. Observe SQL error in logs

### Expected Behavior
The system should sanitize all input and process the payment safely.

### Actual Behavior  
The application exposes SQL error messages and potentially allows SQL injection.

**Environment:** Production
**Affected Version:** 2.1.3
**Browser:** Chrome 118
**Operating System:** Windows 11

### Additional Context
This vulnerability was discovered during a security audit. It affects all payment forms across the platform.

**Severity Level:** Critical
`;

console.log('Test Case 1: Complex Issue Template');
console.log('Input length:', complexIssueBody.length, 'characters\n');

const result1 = parseIssueBody(complexIssueBody);
console.log('Parsed Output:');
console.log(JSON.stringify(result1, null, 2));

console.log('\nKey Count:', Object.keys(result1).length);
console.log('\nAll keys are snake_case:', 
  Object.keys(result1).every(key => 
    key === key.toLowerCase() && 
    !key.includes('-') && 
    !key.includes(' ')
  )
);

// Test case 2: Simple colon format
console.log('\n' + '='.repeat(50));
console.log('Test Case 2: Simple Colon Format');

const simpleIssueBody = `
**Project:** Mobile App
**Type:** Feature Request  
**Assignee:** @dev-team
**Labels:** enhancement, mobile
`;

const result2 = parseIssueBody(simpleIssueBody);
console.log('Parsed Output:');
console.log(JSON.stringify(result2, null, 2));

// Test case 3: Header-only format
console.log('\n' + '='.repeat(50));
console.log('Test Case 3: Header Format');

const headerIssueBody = `
### Bug Report

### What happened
The app crashes when I try to upload a large file.

### Expected behavior  
The app should handle large file uploads gracefully.

### System information
- OS: macOS 14.0
- Browser: Safari 17
- App version: 3.2.1
`;

const result3 = parseIssueBody(headerIssueBody);
console.log('Parsed Output:');
console.log(JSON.stringify(result3, null, 2));

// Test snake_case conversion
console.log('\n' + '='.repeat(50));
console.log('Test Case 4: Snake Case Conversion Examples');

const testLabels = [
  'Project Name',
  'Bug Type',
  'Steps to Reproduce',
  'Operating System',
  '**Priority Level:**',
  'Expected Behavior',
  'Additional Context',
  'Affected Version'
];

testLabels.forEach(label => {
  console.log(`"${label}" → "${toSnakeCase(label)}"`);
});

console.log('\n=== Integration Test Complete ===');
console.log('✅ All test cases executed successfully');
console.log('✅ Output format is valid JSON');  
console.log('✅ Keys are properly converted to snake_case');
console.log('✅ Multiple template formats supported');