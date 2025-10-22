# Issue Body Parser Action

A TypeScript GitHub Action that parses GitHub issue template bodies and extracts key-value pairs with snake_case keys.

## Features

- Fetches GitHub issue data using the GitHub API
- Parses issue bodies from GitHub issue templates
- Converts field labels to snake_case keys (lowercase with underscores)
- Handles multiple template formats:
  - `**Label:** Value` format (markdown bold)
  - `Label: Value` format (plain colon-separated)
  - `### Header` sections with content
  - Mixed format templates
- Returns clean JSON object with parsed data

## Usage

```yaml
steps:
  - name: Parse Issue Body
    id: parse
    uses: ./action
    with:
      issue-number: ${{ github.event.issue.number }}
      github-token: ${{ secrets.GITHUB_TOKEN }}
  
  - name: Use Parsed Data
    run: |
      echo "Parsed data: ${{ steps.parse.outputs.parsed-data }}"
      # Access specific fields using fromJSON
      echo "Project name: ${{ fromJSON(steps.parse.outputs.parsed-data).project_name }}"
```

## Inputs

| Input | Description | Required | Default |
|-------|-------------|----------|---------|
| `issue-number` | The GitHub issue number to parse | Yes | N/A |
| `github-token` | GitHub token for API access | No | `${{ github.token }}` |

## Outputs

| Output | Description |
|--------|-------------|
| `parsed-data` | JSON string containing parsed key-value pairs from the issue body |

## Example Issue Template

The action works with various issue template formats:

```markdown
**Bug Type:** Critical Bug
**Project Name:** My Awesome Project
**Priority:** High

### Description
Detailed description of the issue here.

### Steps to Reproduce
1. Step one
2. Step two
3. Step three

**Environment:** Production
```

This would produce output like:

```json
{
  "bug_type": "Critical Bug",
  "project_name": "My Awesome Project",
  "priority": "High",
  "description": "Detailed description of the issue here.",
  "steps_to_reproduce": "1. Step one\n2. Step two\n3. Step three",
  "environment": "Production"
}
```

## Key Transformation

Labels are automatically converted to snake_case format:
- "Project Name" → `project_name`
- "Bug Type" → `bug_type`
- "Steps to Reproduce" → `steps_to_reproduce`
- Special characters and markdown formatting are removed
- Multiple spaces become single underscores
- Leading/trailing underscores are trimmed

## Development

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run tests
npm test

# Package for distribution
npm run package
```

## Requirements

- Node.js 20+
- GitHub Actions environment
- Valid GitHub token with repository read permissions