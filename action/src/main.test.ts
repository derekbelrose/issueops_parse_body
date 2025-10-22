import { toSnakeCase, parseIssueBody } from './main'

// Since the functions are not exported, we need to extract them for testing
// For now, let's create a simple test that we can run manually

describe('Issue Body Parser', () => {
  describe('toSnakeCase', () => {
    test('converts basic text to snake_case', () => {
      expect(toSnakeCase('Project Name')).toBe('project_name')
      expect(toSnakeCase('Bug Type')).toBe('bug_type')
      expect(toSnakeCase('Priority Level')).toBe('priority_level')
    })

    test('handles special characters', () => {
      expect(toSnakeCase('**Project Name:**')).toBe('project_name')
      expect(toSnakeCase('Steps to Reproduce')).toBe('steps_to_reproduce')
      expect(toSnakeCase('Operating System')).toBe('operating_system')
    })
  })

  describe('parseIssueBody', () => {
    test('parses colon-separated format', () => {
      const body = `**Bug Type:** Critical Bug
**Project Name:** Issue Ops Parser
**Priority:** High`

      const result = parseIssueBody(body)
      expect(result).toEqual({
        bug_type: 'Critical Bug',
        project_name: 'Issue Ops Parser',
        priority: 'High'
      })
    })

    test('parses header format', () => {
      const body = `### Project Name
Issue Ops Parser

### Priority
High

### Description
This is a description of the issue`

      const result = parseIssueBody(body)
      expect(result).toEqual({
        project_name: 'Issue Ops Parser',
        priority: 'High',
        description: 'This is a description of the issue'
      })
    })

    test('handles mixed formats', () => {
      const body = `**Bug Type:** Critical Bug

### Steps to Reproduce
1. Navigate to the homepage
2. Click submit button

**Priority:** High`

      const result = parseIssueBody(body)
      expect(result).toEqual({
        bug_type: 'Critical Bug',
        steps_to_reproduce: '1. Navigate to the homepage\n2. Click submit button',
        priority: 'High'
      })
    })

    test('handles empty body', () => {
      const result = parseIssueBody('')
      expect(result).toEqual({})
    })
  })
})