# Usage Examples

This folder contains examples and common usage patterns for the Linear with Claude toolkit.

---

## Example 1: Basic Import from CSV

**Scenario:** You have a list of issues in a CSV file and want to import them to Linear.

### Steps:

1. **Prepare your CSV** using the template in `templates/linear-import-template.csv`

2. **Update the script** with your project name:
   ```javascript
   // In scripts/import-to-linear.js, change:
   const projects = await linear.projects({
     filter: { name: { eqIgnoreCase: 'YourProjectName' } }
   });
   ```

3. **Run the import**:
   ```bash
   npm run import
   ```

4. **Verify**:
   ```bash
   npm run verify
   ```

---

## Example 2: Update Milestone Dates

**Scenario:** You need to reschedule all milestones to fit a new deadline.

### Steps:

1. **Edit the dates** in `scripts/update-milestone-dates.js`:
   ```javascript
   const MILESTONE_DATES = {
     'Milestone 1': '2026-05-01',
     'Milestone 2': '2026-05-15',
     // ...
   };
   ```

2. **Run the update**:
   ```bash
   npm run update-milestones
   ```

---

## Example 3: Clean Slate Re-Import

**Scenario:** You have duplicates or errors and want to start fresh.

### Steps:

1. **Delete all issues**:
   ```bash
   npm run clean
   ```

2. **Confirm deletion** in Linear (check your project)

3. **Re-import**:
   ```bash
   npm run import
   ```

4. **Verify**:
   ```bash
   npm run verify
   ```

---

## Example 4: Remove Duplicates

**Scenario:** You accidentally imported issues twice.

### Steps:

1. **Run the duplicate detector**:
   ```bash
   node scripts/delete-duplicates.js
   ```

2. **Review the list** of duplicates in the console

3. **Confirm deletion** - the script will keep the oldest version of each issue

---

## Example 5: Custom Script

**Scenario:** You need to do something specific not covered by the existing scripts.

### Template:

```javascript
#!/usr/bin/env node

import { LinearClient } from '@linear/sdk';
import dotenv from 'dotenv';

dotenv.config();

const linear = new LinearClient({
  apiKey: process.env.LINEAR_API_KEY
});

async function myCustomOperation() {
  try {
    // Get your project
    const projects = await linear.projects({
      filter: { name: { eqIgnoreCase: 'MyProject' } }
    });
    const project = projects.nodes[0];

    // Your custom logic here
    console.log(`Working on project: ${project.name}`);

    // Example: Get all issues
    const issues = await linear.issues({
      filter: {
        project: { id: { eq: project.id } }
      },
      first: 250
    });

    console.log(`Found ${issues.nodes.length} issues`);

    // Do something with each issue
    for (const issue of issues.nodes) {
      // ⚠️ CRITICAL: If creating issues, remember the double-await!
      // const issueResult = await linear.createIssue(...);
      // const issue = await issueResult.issue;

      // Rate limiting
      await new Promise(r => setTimeout(r, 100));
    }

    console.log('✅ Done!');
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

myCustomOperation();
```

---

## Common Patterns

### Get a Project

```javascript
const projects = await linear.projects({
  filter: { name: { eqIgnoreCase: 'ProjectName' } }
});
const project = projects.nodes[0];
```

### Get Project Milestones

```javascript
const milestones = await project.projectMilestones();
console.log(`Found ${milestones.nodes.length} milestones`);
```

### Create Issue with Milestone

```javascript
// Step 1: Create issue
const issueResult = await linear.createIssue({
  teamId: process.env.LINEAR_TEAM_ID,
  title: 'Issue Title',
  description: 'Description',
  projectId: project.id,
  priority: 2, // 1=urgent, 2=high, 3=medium, 4=low
});

// Step 2: Await the issue (CRITICAL!)
const issue = await issueResult.issue;

console.log(`✓ Created: ${issue.identifier}`);

// Step 3: Associate with milestone
if (milestoneId) {
  await linear.updateIssue(issue.id, {
    projectMilestoneId: milestoneId
  });
  console.log(`✓ Associated with milestone`);
}

// Step 4: Rate limiting
await new Promise(resolve => setTimeout(resolve, 100));
```

### Delete Issues Safely

```javascript
// Get issues for a specific project
const issues = await linear.issues({
  filter: {
    project: { id: { eq: projectId } }
  },
  first: 250
});

console.log(`Found ${issues.nodes.length} issues to delete`);

// Delete each one
for (const issue of issues.nodes) {
  await linear.deleteIssue(issue.id);
  console.log(`✓ Deleted: ${issue.identifier}`);

  // Rate limiting
  await new Promise(resolve => setTimeout(resolve, 100));
}
```

### Filter Issues by State

```javascript
const issues = await linear.issues({
  filter: {
    project: { id: { eq: projectId } },
    state: { type: { eq: 'started' } } // backlog, unstarted, started, completed, canceled
  }
});
```

### Update Multiple Issues

```javascript
for (const issue of issues.nodes) {
  await linear.updateIssue(issue.id, {
    priority: 1, // Change priority
    // Other fields you can update:
    // title: 'New Title',
    // description: 'New Description',
    // stateId: 'state-id-here',
    // assigneeId: 'user-id-here',
  });

  console.log(`✓ Updated: ${issue.identifier}`);

  // Rate limiting
  await new Promise(resolve => setTimeout(resolve, 100));
}
```

---

## Tips for Writing Custom Scripts

1. **Always filter by project ID** to avoid affecting other projects
2. **Remember the double-await pattern** when creating issues
3. **Add rate limiting** (100-200ms) between API calls
4. **Log everything** for debugging
5. **Test with `DRY_RUN=true`** first if possible
6. **Verify your filters** before destructive operations
7. **Use descriptive variable names** for clarity

---

## Need Help?

1. Check the [Full Methodology](../Linear-Integration-Methodology.md)
2. Review the [Main README](../README.md)
3. Ask Claude with the prompt template from the README
4. Look at the existing scripts in `scripts/` for reference

---

**Happy coding!** 🚀
