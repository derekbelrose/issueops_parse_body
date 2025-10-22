#!/bin/bash

# GitHub Issue Body Parser
# Fetches a GitHub issue and parses its body into JSON key/value pairs
# Usage: ./parse_issue_body.sh <owner> <repo> <issue_number>

set -e

# Function to display usage
usage() {
    echo "Usage: $0 <owner> <repo> <issue_number>"
    echo "  owner        - GitHub repository owner"
    echo "  repo         - GitHub repository name" 
    echo "  issue_number - GitHub issue number"
    echo ""
    echo "Example: $0 octocat Hello-World 1"
    exit 1
}

# Function to convert text to snake_case
to_snake_case() {
    echo "$1" | tr '[:upper:]' '[:lower:]' | sed 's/[[:space:]]\+/_/g' | sed 's/[^a-z0-9_]//g' | sed 's/__\+/_/g' | sed 's/^_\|_$//g'
}

# Function to escape JSON strings
escape_json() {
    # Use printf to properly handle escape sequences and newlines
    printf '%s' "$1" | sed 's/\\/\\\\/g' | sed 's/"/\\"/g' | sed ':a;N;$!ba;s/\n/\\n/g' | sed 's/\t/\\t/g' | sed 's/\r/\\r/g'
}

# Check if correct number of arguments provided
if [ $# -ne 3 ]; then
    echo "Error: Invalid number of arguments"
    usage
fi

OWNER="$1"
REPO="$2" 
ISSUE_NUMBER="$3"

# Validate arguments
if [[ ! "$OWNER" =~ ^[a-zA-Z0-9._-]+$ ]]; then
    echo "Error: Invalid owner format"
    exit 1
fi

if [[ ! "$REPO" =~ ^[a-zA-Z0-9._-]+$ ]]; then
    echo "Error: Invalid repo format"
    exit 1
fi

if [[ ! "$ISSUE_NUMBER" =~ ^[0-9]+$ ]]; then
    echo "Error: Issue number must be a positive integer"
    exit 1
fi

# Check if gh CLI is available
if ! command -v gh &> /dev/null; then
    echo "Error: gh CLI is not installed or not in PATH"
    exit 1
fi

# Fetch issue data using gh API
echo "Fetching issue #$ISSUE_NUMBER from $OWNER/$REPO..." >&2

ISSUE_DATA=$(gh api "repos/$OWNER/$REPO/issues/$ISSUE_NUMBER" 2>/dev/null) || {
    echo "Error: Failed to fetch issue. Check if the issue exists and you have access to the repository." >&2
    exit 1
}

# Extract the issue body
ISSUE_BODY=$(echo "$ISSUE_DATA" | jq -r '.body // ""')

if [ -z "$ISSUE_BODY" ] || [ "$ISSUE_BODY" = "null" ]; then
    echo "Error: Issue body is empty or null" >&2
    exit 1
fi

# Parse the issue body for key/value pairs
# This handles common GitHub issue template formats:
# - "Label: Value" format  
# - "### Label" followed by value on next lines
# - "**Label:** Value" format

# Convert issue body to array of lines for processing
IFS=$'\n' read -rd '' -a lines <<< "$ISSUE_BODY" || true

echo "{"

FIRST_PAIR=true
i=0
total_lines=${#lines[@]}

# Function to output a key-value pair
output_pair() {
    local label="$1"
    local value="$2"
    
    # Clean up label (remove markdown formatting)
    label=$(echo "$label" | sed 's/\*\*//g' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')
    
    # Clean up value (remove markdown formatting and trim whitespace)
    value=$(echo "$value" | sed 's/\*\*//g' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')
    
    # Skip if label or value is empty
    if [ -n "$label" ] && [ -n "$value" ]; then
        key=$(to_snake_case "$label")
        escaped_value=$(escape_json "$value")
        
        if [ "$FIRST_PAIR" = true ]; then
            FIRST_PAIR=false
        else
            echo ","
        fi
        
        echo -n "  \"$key\": \"$escaped_value\""
    fi
}

while [ $i -lt $total_lines ]; do
    line="${lines[$i]}"
    
    # Skip empty lines and lines with only whitespace  
    if [[ -z "${line// }" ]]; then
        ((i++))
        continue
    fi
    
    # Handle "Label: Value" format (including **Label:** format)
    if [[ "$line" =~ ^([^:]+):[[:space:]]*(.*)$ ]]; then
        label="${BASH_REMATCH[1]}"
        value="${BASH_REMATCH[2]}"
        output_pair "$label" "$value"
        ((i++))
        continue
    fi
    
    # Handle "### Label" format (collect following non-empty lines as value)
    if [[ "$line" =~ ^###[[:space:]]*(.+)$ ]]; then
        section_label="${BASH_REMATCH[1]}"
        section_content=""
        ((i++))
        
        # Collect all content until next header or end
        while [ $i -lt $total_lines ]; do
            next_line="${lines[$i]}"
            
            # Stop at next header
            if [[ "$next_line" =~ ^#{1,6}[[:space:]] ]]; then
                ((i--))  # Step back so main loop will process this line
                break
            fi
            
            # Skip empty lines but add them to section content if we have content
            if [[ -z "${next_line// }" ]]; then
                if [ -n "$section_content" ]; then
                    section_content="$section_content"$'\n'"$next_line"
                fi
                ((i++))
                continue
            fi
            
            # Check if this line is a "Label: Value" format within the section
            if [[ "$next_line" =~ ^([^:]+):[[:space:]]*(.*)$ ]]; then
                # Output any accumulated section content first
                if [ -n "$section_content" ]; then
                    output_pair "$section_label" "$section_content"
                    section_content=""
                    section_label=""
                fi
                
                # Output this label:value pair
                label="${BASH_REMATCH[1]}"
                value="${BASH_REMATCH[2]}"
                output_pair "$label" "$value"
            else
                # Add to section content
                if [ -n "$section_content" ]; then
                    section_content="$section_content"$'\n'"$next_line"
                else
                    section_content="$next_line"
                fi
            fi
            ((i++))
        done
        
        # Output any remaining section content
        if [ -n "$section_content" ] && [ -n "$section_label" ]; then
            output_pair "$section_label" "$section_content"
        fi
    fi
    
    ((i++))
done

echo ""
echo "}"