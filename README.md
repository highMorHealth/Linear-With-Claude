# Linear with Claude Integration Toolkit

> A complete toolkit for integrating Linear with Claude AI using the official Linear SDK

---

## 🚀 Quick Start

### Prerequisites

- Node.js v18 or higher
- Linear API key ([get yours here](https://linear.app/settings/api))
- Linear Team ID
- Claude Code or Claude AI with Bash access

### Installation

```bash
# 1. Clone or download this toolkit
cd Linear-With-Claude

# 2. Install dependencies
npm install

# 3. Configure your environment
cp .env.template .env
# Edit .env with your Linear API key and Team ID

# 4. Run your first import (dry run)
node scripts/import-to-linear.js
```

---

## 📚 What's Included

### Documentation
- **`Linear-Integration-Methodology.md`** - Complete methodology guide (markdown)
- **`Linear-Integration-Methodology.docx`** - Same guide in Word format
- **`README.md`** - This file (quick start guide)

### Scripts
- **`import-to-linear.js`** - Import issues from CSV to Linear
- **`delete-all-issues.js`** - Clean up all issues from a project
- **`verify-import.js`** - Verify import completeness
- **`update-milestone-dates.js`** - Update milestone target dates
- **`delete-duplicates.js`** - Remove duplicate issues

### Templates
- **`.env.template`** - Environment configuration template
- **`linear-import-template.csv`** - CSV structure for imports
- **`package.json`** - Node.js dependencies

---

## 🎯 Common Use Cases

### Import Issues from CSV

1. Prepare your CSV file using `templates/linear-import-template.csv` as a guide
2. Place your CSV in the project root as `linear-import.csv`
3. Update the script with your project name
4. Run: `node scripts/import-to-linear.js`

### Clean Slate Re-Import

If you have duplicates or want to start fresh:

```bash
# 1. Delete all issues
node scripts/delete-all-issues.js

# 2. Verify deletion
node scripts/verify-import.js

# 3. Re-import
node scripts/import-to-linear.js
```

### Update Milestone Dates

```bash
# Edit the MILESTONE_DATES object in the script
node scripts/update-milestone-dates.js
```

---

## ⚙️ Configuration

### Environment Variables

Create a `.env` file with:

```env
LINEAR_API_KEY=lin_api_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
LINEAR_TEAM_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
DRY_RUN=false
```

**Security Note:** Never commit your `.env` file! It's already in `.gitignore`.

---

## 🔑 Key Concepts

### The Critical Double-Await Pattern

**This is the #1 thing to remember:**

```javascript
// ❌ WRONG - Silent failure
const issueResult = await linear.createIssue(input);
const issue = issueResult.issue; // This is a Promise!
console.log(issue.id); // undefined

// ✅ CORRECT - Must await twice
const issueResult = await linear.createIssue(input);
const issue = await issueResult.issue; // Await the promise!
console.log(issue.id); // HIG-1234
```

Without the second `await`, your script will appear to work but nothing will actually be created.

### Milestone Associations

You cannot set `projectMilestoneId` during issue creation. You must:

1. Create the issue
2. Await the issue promise
3. Update the issue with the milestone ID

```javascript
const issueResult = await linear.createIssue(issueInput);
const issue = await issueResult.issue;

await linear.updateIssue(issue.id, {
  projectMilestoneId: milestoneId
});
```

### Rate Limiting

Always add delays between API calls:

```javascript
await new Promise(resolve => setTimeout(resolve, 100)); // 100ms delay
```

---

## 📖 Using with Claude

### Prompt Template

Share this toolkit with your team and provide this prompt to Claude:

```
I'm using the Linear-With-Claude Integration Toolkit. Please help me:

1. [Describe what you want to do: import issues, update milestones, etc.]
2. My project name in Linear is: [ProjectName]
3. [Any specific requirements]

Important reminders:
- Always await both issueResult AND issueResult.issue
- Add rate limiting (100ms) between API calls
- Filter operations by project ID for safety

My environment is already configured with LINEAR_API_KEY and LINEAR_TEAM_ID.
```

---

## 🛠️ Customizing Scripts

All scripts in the `scripts/` folder can be customized:

### Change Project Name

Find and replace `'learnMor'` with your project name:

```javascript
const projects = await linear.projects({
  filter: { name: { eqIgnoreCase: 'YourProjectName' } }
});
```

### Adjust Rate Limiting

Modify the delay duration:

```javascript
// Faster (use with caution)
await new Promise(resolve => setTimeout(resolve, 50));

// Slower (safer for large imports)
await new Promise(resolve => setTimeout(resolve, 200));
```

### Change CSV Path

Update the CSV file path:

```javascript
const CSV_FILE = './your-custom-file.csv';
```

---

## 🐛 Troubleshooting

### Issue: "LINEAR_API_KEY not found"

**Solution:** Make sure you've created a `.env` file from the template and added your credentials.

```bash
cp .env.template .env
# Then edit .env with your actual API key
```

### Issue: Undefined issue.id

**Solution:** You forgot the second await. See the "Critical Double-Await Pattern" above.

### Issue: Rate limit errors

**Solution:** Increase the delay between API calls from 100ms to 200ms.

### Issue: Issues created in wrong project

**Solution:** Verify your project name filter is correct and check the console logs to confirm the project ID.

### Issue: Can't see issues under milestones

**Solution:** The issues weren't properly associated. Run the script again (it will skip existing issues) or manually associate them:

```bash
node scripts/verify-import.js
```

---

## 📦 What's Different from MCP?

This toolkit uses **direct SDK integration** instead of MCP (Model Context Protocol):

### Benefits:
✅ No server process required
✅ Full control over API calls
✅ Easy debugging with standard Node.js tools
✅ Scripts are portable and version-controllable
✅ Straightforward rate limiting
✅ Complete visibility into operations

### When to use this approach:
- Project management tool integrations (Linear, Jira, etc.)
- Bulk data imports/exports
- Automated issue management
- Milestone and project scheduling
- Any scenario where you need full control

---

## 🤝 Contributing

Found a bug or have an improvement? This toolkit is designed to be shared and improved by the team.

### Best Practices:
1. Never commit `.env` files
2. Test changes with `DRY_RUN=true` first
3. Always filter operations by project ID
4. Add comprehensive logging
5. Include rate limiting in all scripts

---

## 📄 License

Internal use for HighMor team and collaborators.

---

## 🔗 Resources

- [Linear API Documentation](https://developers.linear.app/docs)
- [Linear SDK on npm](https://www.npmjs.com/package/@linear/sdk)
- [Full Methodology Guide](./Linear-Integration-Methodology.md)

---

## 💡 Pro Tips

1. **Always test with small datasets first** - Import 5-10 issues to verify everything works
2. **Use descriptive milestone names** - "Foundation & Infrastructure" instead of "M1"
3. **Keep your CSV file** - You can always delete and re-import cleanly
4. **Log everything** - The scripts include comprehensive logging by default
5. **Clean slate is faster** - Delete and re-import rather than fixing duplicates

---

## 📞 Support

For questions or issues with this toolkit:
1. Check the [Full Methodology Guide](./Linear-Integration-Methodology.md)
2. Review the troubleshooting section above
3. Ask Claude with the prompt template above
4. Contact your team's Claude integration expert

---

**Version:** 1.0
**Last Updated:** April 16, 2026
**Maintained by:** HighMor Team
