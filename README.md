# Issue Body Parser

A bash script that fetches GitHub issues and parses their bodies into JSON key/value pairs.

## Usage

```bash
./parse_issue_body.sh <owner> <repo> <issue_number>
```

### Parameters

- `owner` - GitHub repository owner (username or organization)
- `repo` - GitHub repository name  
- `issue_number` - GitHub issue number

### Example

```bash
./parse_issue_body.sh octocat Hello-World 1
```

## Features

- Fetches issue data using GitHub CLI (`gh`)
- Parses issue body from GitHub issue templates
- Converts field labels to snake_case keys
- Outputs clean JSON format
- Handles multiple template formats:
  - `**Label:** Value` format
  - `### Header` sections with content
  - Mixed format templates

## Requirements

- GitHub CLI (`gh`) must be installed and authenticated
- `jq` for JSON processing (optional, used for validation)
- Bash 4.0+ for array support

## Testing

The script includes comprehensive error handling and parameter validation. You can test the output format by running:

```bash
./parse_issue_body.sh <owner> <repo> <issue_number> | jq .
```

This will validate that the output is properly formatted JSON.

## Output Format

The script outputs a JSON object with key/value pairs extracted from the issue body:

```json
{
  "project_name": "My Awesome Project",
  "priority_level": "High", 
  "description": "Bug description here"
}
```

Keys are automatically converted to snake_case format (lowercase with underscores).

See `example_output.json` for a comprehensive example of parsed issue data.