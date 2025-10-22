import * as core from '@actions/core'
import * as github from '@actions/github'

/**
 * Convert text to snake_case format
 * - Converts to lowercase
 * - Replaces spaces and other non-alphanumeric chars with underscores
 * - Removes multiple consecutive underscores
 * - Trims leading/trailing underscores
 */
export function toSnakeCase(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
}

/**
 * Parse issue body text and extract key-value pairs from GitHub issue templates
 * Handles multiple template formats:
 * - "Label: Value" format
 * - "### Label" followed by value on next lines
 * - "**Label:** Value" format (bold markdown)
 */
export function parseIssueBody(body: string): Record<string, string> {
  const result: Record<string, string> = {}
  
  if (!body) {
    return result
  }

  const lines = body.split('\n')
  let i = 0

  while (i < lines.length) {
    const line = lines[i].trim()
    
    // Skip empty lines
    if (!line) {
      i++
      continue
    }

    // Handle "Label: Value" format (including **Label:** format)
    const colonMatch = line.match(/^(.+?):\s*(.*)$/)
    if (colonMatch) {
      let label = colonMatch[1].replace(/\*\*/g, '').trim() // Remove markdown bold formatting
      let value = colonMatch[2].replace(/\*\*/g, '').trim() // Remove all markdown bold formatting from value
      
      if (label && value) {
        const key = toSnakeCase(label)
        result[key] = value
      }
      i++
      continue
    }

    // Handle "### Label" format (collect following non-empty lines as value)
    const headerMatch = line.match(/^#{1,6}\s*(.+)$/)
    if (headerMatch) {
      const sectionLabel = headerMatch[1].trim()
      let sectionContent = ''
      i++
      
      // Collect all content until next header or end
      while (i < lines.length) {
        const nextLine = lines[i]
        
        // Stop at next header
        if (nextLine.match(/^#{1,6}\s/)) {
          i-- // Step back so main loop will process this line
          break
        }
        
        const trimmedNext = nextLine.trim()
        
        // Check if this line is a "Label: Value" format within the section
        const nestedColonMatch = trimmedNext.match(/^(.+?):\s*(.*)$/)
        if (nestedColonMatch && trimmedNext.includes(':')) {
          // Output any accumulated section content first
          if (sectionContent.trim()) {
            const key = toSnakeCase(sectionLabel)
            result[key] = sectionContent.trim()
            sectionContent = ''
          }
          
          // Output this label:value pair
          let nestedLabel = nestedColonMatch[1].replace(/\*\*/g, '').trim()
          let nestedValue = nestedColonMatch[2].replace(/\*\*/g, '').trim()
          
          if (nestedLabel && nestedValue) {
            const nestedKey = toSnakeCase(nestedLabel)
            result[nestedKey] = nestedValue
          }
        } else {
          // Add to section content
          if (sectionContent) {
            sectionContent += '\n' + nextLine
          } else {
            sectionContent = nextLine
          }
        }
        i++
      }
      
      // Output any remaining section content
      if (sectionContent.trim() && sectionLabel) {
        const key = toSnakeCase(sectionLabel)
        result[key] = sectionContent.trim()
      }
    }
    
    i++
  }

  return result
}

/**
 * Main function that runs the GitHub Action
 */
async function run(): Promise<void> {
  try {
    // Get inputs
    const issueNumber = parseInt(core.getInput('issue-number'), 10)
    const githubToken = core.getInput('github-token') || process.env.GITHUB_TOKEN || ''
    
    // Validate inputs
    if (!issueNumber || isNaN(issueNumber)) {
      throw new Error('Invalid issue number provided')
    }
    
    if (!githubToken) {
      throw new Error('GitHub token is required')
    }

    // Get repository context
    const context = github.context
    const owner = context.repo.owner
    const repo = context.repo.repo
    
    core.info(`Fetching issue #${issueNumber} from ${owner}/${repo}`)
    
    // Create GitHub client
    const octokit = github.getOctokit(githubToken)
    
    // Fetch issue data
    const { data: issue } = await octokit.rest.issues.get({
      owner,
      repo,
      issue_number: issueNumber
    })
    
    if (!issue.body) {
      core.warning('Issue body is empty')
      core.setOutput('parsed-data', JSON.stringify({}))
      return
    }
    
    core.info('Parsing issue body...')
    
    // Parse the issue body
    const parsedData = parseIssueBody(issue.body)
    
    // Output the result
    const jsonOutput = JSON.stringify(parsedData, null, 2)
    core.info(`Parsed data: ${jsonOutput}`)
    core.setOutput('parsed-data', JSON.stringify(parsedData))
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error)
    core.setFailed(`Action failed: ${errorMessage}`)
  }
}

// Run the action
run()