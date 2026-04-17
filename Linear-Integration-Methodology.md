# Linear Integration Methodology

**Direct SDK Integration via Node.js Scripts**

---

## Overview

This document describes a proven methodology for integrating with Linear (or similar project management tools) using Claude AI. Instead of relying on MCP (Model Context Protocol), this approach uses the official Linear SDK directly through Node.js scripts for maximum control and reliability.

---

## Why This Approach?

### Benefits:

- ✅ **Direct Control**: Full access to all SDK methods and features
- ✅ **No Server Required**: No MCP server process or additional infrastructure needed
- ✅ **Easy Debugging**: Standard Node.js debugging tools and practices apply
- ✅ **Portable**: Scripts can be version controlled and shared across teams
- ✅ **Rate Limiting**: Easy to implement delays between API calls to respect rate limits
- ✅ **Auditable**: All operations are logged and traceable

---

## Prerequisites

Before starting, ensure you have:

1. **Node.js** installed (v18 or higher recommended)
2. **Linear API key** (get from https://linear.app/settings/api)
3. **Linear Team ID** (can be found in team settings or retrieved via API)
4. **Access to Claude Code** or Claude AI with Bash tool access

---

## Step-by-Step Implementation

### Step 1: Project Setup

Create a new directory for your integration scripts and initialize the Node.js project:

```bash
mkdir linear-integration
cd linear-integration
npm init -y
echo '{"type": "module"}' > package.json
```

### Step 2: Install Dependencies

```bash
npm install @linear/sdk csv-parse dotenv
```

### Step 3: Configure Environment

Create a `.env` file with your credentials:

```env
LINEAR_API_KEY=your_api_key_here
LINEAR_TEAM_ID=your_team_id_here
```

⚠️ **Important**: Add `.env` to your `.gitignore` file to prevent committing sensitive credentials.

---

## Critical Pattern: Awaiting Promises

### ⚠️ CRITICAL: The Double-Await Pattern

The Linear SDK returns **nested promises** that **MUST** be awaited twice. Missing this will cause silent failures:

#### ❌ WRONG - Missing second await

```javascript
const issueResult = await linear.createIssue(issueInput);
const issue = issueResult.issue; // This is a Promise!
console.log(issue.id); // undefined ❌
```

#### ✅ CORRECT - Await both promises

```javascript
const issueResult = await linear.createIssue(issueInput);
const issue = await issueResult.issue; // Must await! ✅
console.log(issue.id); // HIG-1234 ✅
```

**What happens if you forget:**
- `issue.id` will be `undefined`
- `issue.identifier` will be `undefined`
- Milestone associations will fail silently
- Issues appear to be created but aren't properly initialized

---

## Example: Basic Import Script

Here's a complete example script that imports issues to Linear:

```javascript
import { LinearClient } from '@linear/sdk';
import dotenv from 'dotenv';

dotenv.config();

const linear = new LinearClient({
  apiKey: process.env.LINEAR_API_KEY
});

async function importIssues() {
  // Get project
  const projects = await linear.projects({
    filter: { name: { eqIgnoreCase: 'MyProject' } }
  });
  const project = projects.nodes[0];

  // Get project milestones
  const milestones = await project.projectMilestones();
  const milestone = milestones.nodes[0];

  // Create issue
  const issueResult = await linear.createIssue({
    teamId: process.env.LINEAR_TEAM_ID,
    title: 'Issue Title',
    description: 'Issue Description',
    projectId: project.id,
    priority: 2, // High priority
  });

  // ⚠️ CRITICAL: Must await the issue promise!
  const issue = await issueResult.issue;

  console.log(`✓ Created: ${issue.identifier}`);

  // Associate with milestone (must be done after creation)
  await linear.updateIssue(issue.id, {
    projectMilestoneId: milestone.id
  });

  console.log(`✓ Associated with milestone: ${milestone.name}`);

  // Rate limiting - wait 100ms before next operation
  await new Promise(resolve => setTimeout(resolve, 100));
}

importIssues().catch(console.error);
```

---

## Project Structure

Recommended file organization:

```
project/
├── .env                    # API keys (never commit!)
├── .gitignore             # Include .env here
├── package.json           # Dependencies with "type": "module"
├── import-to-linear.js    # Main import script
├── delete-duplicates.js   # Cleanup utilities
├── update-milestones.js   # Update milestone dates
├── verify-import.js       # Validation scripts
└── data.csv              # Source data (if applicable)
```

---

## Common Operations

### Get a Project

```javascript
const projects = await linear.projects({
  filter: { name: { eqIgnoreCase: 'ProjectName' } }
});
const project = projects.nodes[0];
```

### Create Issue with Milestone

```javascript
// Step 1: Create the issue
const issueResult = await linear.createIssue({
  teamId: LINEAR_TEAM_ID,
  title: 'Issue Title',
  description: 'Description',
  projectId: projectId,
  priority: 2,
});

// Step 2: Await the issue promise (CRITICAL!)
const issue = await issueResult.issue;

// Step 3: Associate with milestone (separate operation)
if (projectMilestoneId) {
  await linear.updateIssue(issue.id, {
    projectMilestoneId: projectMilestoneId
  });
}
```

### Delete Issues Safely

```javascript
// Get issues filtered by project
const issues = await linear.issues({
  filter: {
    project: { id: { eq: projectId } }
  },
  first: 250
});

// Delete each issue
for (const issue of issues.nodes) {
  await linear.deleteIssue(issue.id);

  // Rate limiting
  await new Promise(resolve => setTimeout(resolve, 100));
}
```

### Update Milestone Dates

```javascript
await linear.updateProjectMilestone(milestoneId, {
  targetDate: '2026-06-15' // YYYY-MM-DD format
});
```

---

## Best Practices

### 1. Always Test First

- Run imports with a small subset of data first to verify the process works correctly
- Use a test project or milestone to avoid polluting production data
- Verify queries and filters before running destructive operations

### 2. Implement Rate Limiting

```javascript
// Add delay between API calls
await new Promise(resolve => setTimeout(resolve, 100)); // 100ms
```

- Add 100-200ms delays between API calls to respect Linear's rate limits
- Monitor API response headers for rate limit information
- Increase delays if you receive rate limit errors

### 3. Clean Slate Approach

When dealing with duplicates or errors:
- **Delete everything** and re-import cleanly
- This is faster and more reliable than trying to fix issues in place
- Keep your source data (CSV) intact so you can always re-import

### 4. Filter Safely

```javascript
// Always filter by project ID
const issues = await linear.issues({
  filter: {
    project: { id: { eq: projectId } }
  }
});
```

- Always filter operations by project ID to avoid affecting other projects
- Verify filters are working correctly before running destructive operations
- Add safety checks to confirm you're operating on the correct project

### 5. Log Everything

```javascript
console.log(`[${index + 1}/${total}] ${issue.title}`);
console.log(`   ✓ Created: ${issue.identifier}`);
console.log(`   ✓ Associated with milestone`);
```

- Log each operation with clear progress indicators
- Include identifiers and titles for easy debugging
- Use emojis (✓, ✗, ⚠️) for visual clarity in logs

---

## Using This Methodology with Claude

### Prompt Template

To have Claude implement this methodology, use this prompt:

```
I need to integrate with Linear using the Direct SDK Integration methodology. Please:

1. Set up the project with @linear/sdk, csv-parse, and dotenv
2. Create scripts to [describe your operation: import issues, update milestones, etc.]
3. Remember to await BOTH the issueResult AND issueResult.issue promises
4. Include rate limiting (100ms delay) between API calls
5. Filter all operations by project ID to ensure safety
6. Add comprehensive logging for each operation

My Linear API key is: [your key]
My Team ID is: [your team ID]

[Additional context about your data or requirements]
```

---

## Common Issues and Solutions

### Issue: Undefined `issue.id` or `issue.identifier`

**Symptom**: Getting `undefined` when trying to access issue properties

**Solution**: You're missing the second await. Change:
```javascript
const issue = issueResult.issue; // ❌
```
to:
```javascript
const issue = await issueResult.issue; // ✅
```

---

### Issue: Milestone associations not working

**Symptom**: Issues are created but don't appear under milestones

**Solution**: You cannot set `projectMilestoneId` during issue creation. Create the issue first, then update it:

```javascript
// ❌ WRONG - projectMilestoneId in createIssue doesn't work
const issueResult = await linear.createIssue({
  teamId,
  title,
  projectMilestoneId: milestoneId // This won't work!
});

// ✅ CORRECT - Update after creation
const issueResult = await linear.createIssue({ teamId, title });
const issue = await issueResult.issue;

await linear.updateIssue(issue.id, {
  projectMilestoneId: milestoneId
});
```

---

### Issue: Rate limit errors

**Symptom**: API returns 429 Too Many Requests errors

**Solution**: Add delays between API calls:

```javascript
// After each API operation
await new Promise(resolve => setTimeout(resolve, 100)); // 100ms

// For bulk operations, increase to 200ms
await new Promise(resolve => setTimeout(resolve, 200)); // 200ms
```

---

### Issue: Issues created in wrong project

**Symptom**: Issues appear in multiple projects or wrong project

**Solution**: Always filter by project ID and verify before operations:

```javascript
// Get project first
const project = await linear.project(projectId);
console.log(`Operating on project: ${project.name}`);

// Filter all queries by project
const issues = await linear.issues({
  filter: {
    project: { id: { eq: projectId } }
  }
});

// Double-check before destructive operations
console.log(`Found ${issues.nodes.length} issues in ${project.name}`);
```

---

### Issue: Silent failures during import

**Symptom**: Script reports success but issues aren't created

**Solution**: Missing await on the issue promise. The script continues before the issue is created:

```javascript
// ❌ Silent failure
const issueResult = await linear.createIssue(input);
return { success: true, issue: issueResult.issue }; // Promise, not issue!

// ✅ Correct
const issueResult = await linear.createIssue(input);
const issue = await issueResult.issue; // Wait for issue
return { success: true, issue }; // Now it's the actual issue
```

---

## Advanced Patterns

### Batch Import with Progress Tracking

```javascript
async function batchImport(records) {
  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    console.log(`\n[${i + 1}/${records.length}] ${record.title}`);

    try {
      // Create issue
      const issueResult = await linear.createIssue({
        teamId: LINEAR_TEAM_ID,
        title: record.title,
        description: record.description,
        projectId: projectId,
      });

      const issue = await issueResult.issue;
      console.log(`   ✓ Created: ${issue.identifier}`);

      // Associate with milestone if specified
      if (record.milestoneId) {
        await linear.updateIssue(issue.id, {
          projectMilestoneId: record.milestoneId
        });
        console.log(`   ✓ Associated with milestone`);
      }

      successCount++;
    } catch (error) {
      console.error(`   ✗ Error: ${error.message}`);
      errorCount++;
    }

    // Rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  console.log(`\n✨ Import Complete!`);
  console.log(`✓ Success: ${successCount}`);
  console.log(`✗ Errors: ${errorCount}`);
}
```

### Verify Import

```javascript
async function verifyImport(expectedTitles) {
  const project = await getProject('ProjectName');
  const issues = await linear.issues({
    filter: {
      project: { id: { eq: project.id } }
    },
    first: 250
  });

  const existingTitles = new Set(issues.nodes.map(i => i.title));

  const missing = expectedTitles.filter(t => !existingTitles.has(t));

  if (missing.length === 0) {
    console.log('✅ All issues imported successfully!');
  } else {
    console.log(`❌ Missing ${missing.length} issues:`);
    missing.forEach(t => console.log(`   - ${t}`));
  }
}
```

---

## Lessons Learned

### Key Takeaways from Real Implementation

1. **Always verify with small test imports first**
   - Start with 5-10 issues to test the process
   - Verify filters, milestones, and associations work correctly
   - Delete test data and re-import cleanly

2. **Delete and re-import cleanly rather than fixing duplicates**
   - Cleaning up duplicates is complex and error-prone
   - Deleting all issues and re-importing is faster and more reliable
   - Keep source data (CSV) intact for easy re-imports

3. **Use descriptive milestone names, not generic numbers**
   - "Foundation & Infrastructure Setup" instead of "Milestone 1"
   - Makes the project more readable and professional
   - Easier to understand progress at a glance

4. **Create milestones within projects, not as separate projects**
   - Use `linear.createProjectMilestone()`, not `linear.createProject()`
   - Milestones should be nested under a parent project
   - Issues can then be associated with both project and milestone

5. **The double-await pattern is non-negotiable**
   - This is the #1 cause of silent failures
   - Always: `const issue = await issueResult.issue`
   - Without it, everything appears to work but nothing actually happens

---

## Conclusion

This methodology provides a reliable, maintainable approach to Linear integration that gives you full control over the import process.

### Key Success Factors:

✅ **Always await nested promises** (especially `issueResult.issue`)
✅ **Implement rate limiting** to respect API limits
✅ **Test with small datasets** first
✅ **Use the clean slate approach** when dealing with errors
✅ **Filter operations by project ID** for safety
✅ **Log everything** for debugging and verification

By following these patterns, Claude can reliably integrate with Linear and other similar platforms using their official SDKs.

---

## Additional Resources

- **Linear API Documentation**: https://developers.linear.app/docs
- **Linear SDK on npm**: https://www.npmjs.com/package/@linear/sdk
- **Linear SDK GitHub**: https://github.com/linear/linear

---

**Document Version:** 1.0
**Last Updated:** April 16, 2026
**Author:** Created via Claude Code for HighMor Team
