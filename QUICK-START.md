# 🚀 Quick Start Guide

## Setup (5 minutes)

```bash
# 1. Navigate to the toolkit
cd "Linear-With-Claude"

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.template .env
# Edit .env with your Linear API key and Team ID

# 4. Test the connection
node scripts/verify-import.js
```

---

## Most Common Commands

### Import Issues from CSV
```bash
npm run import
```

### Verify Import
```bash
npm run verify
```

### Clean All Issues (Fresh Start)
```bash
npm run clean
```

### Update Milestone Dates
```bash
npm run update-milestones
```

---

## Quick File Reference

| File | Purpose |
|------|---------|
| `README.md` | Main documentation & troubleshooting |
| `Linear-Integration-Methodology.md` | Complete methodology guide |
| `.env.template` | Environment configuration template |
| `scripts/import-to-linear.js` | Import issues from CSV |
| `scripts/delete-all-issues.js` | Delete all issues in project |
| `scripts/verify-import.js` | Verify import completeness |
| `scripts/update-milestone-dates.js` | Update milestone dates |
| `scripts/delete-duplicates.js` | Remove duplicate issues |
| `templates/linear-import-template.csv` | CSV structure template |
| `examples/README.md` | Usage examples & patterns |

---

## ⚠️ Critical Reminder

**The Double-Await Pattern:**

```javascript
// ❌ WRONG
const issueResult = await linear.createIssue(input);
const issue = issueResult.issue; // Promise!

// ✅ CORRECT
const issueResult = await linear.createIssue(input);
const issue = await issueResult.issue; // Must await!
```

---

## 📞 Getting Help

1. Check `README.md` - Main docs & troubleshooting
2. Read `Linear-Integration-Methodology.md` - Full guide
3. Review `examples/README.md` - Common patterns
4. Ask Claude with this prompt:

```
I'm using the Linear-With-Claude toolkit. I need help with [your issue].

My environment is configured with LINEAR_API_KEY and LINEAR_TEAM_ID.
My project name is: [ProjectName]

[Describe what you're trying to do]
```

---

## 🎯 Pro Tips

✅ Always test with DRY_RUN=true first
✅ Start with small datasets (5-10 issues)
✅ Use descriptive milestone names
✅ Keep your CSV file for easy re-imports
✅ Delete and re-import rather than fixing duplicates
✅ Filter all operations by project ID

---

**Ready to go!** 🚀

Open `README.md` for full documentation.
