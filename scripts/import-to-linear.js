#!/usr/bin/env node

/**
 * learnMor Linear Import Script
 *
 * Imports all milestones and issues from CSV to Linear using GraphQL API
 *
 * Usage:
 *   1. npm install
 *   2. Create .env file with LINEAR_API_KEY and LINEAR_TEAM_ID
 *   3. node import-to-linear.js
 */

import { LinearClient } from '@linear/sdk';
import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const LINEAR_API_KEY = process.env.LINEAR_API_KEY;
const LINEAR_TEAM_ID = process.env.LINEAR_TEAM_ID;
const CSV_FILE = './linear-import.csv';
const DRY_RUN = process.env.DRY_RUN === 'true';
const MILESTONE_FILTER = process.env.MILESTONE_FILTER || null;

// Milestone name mapping (from PRD)
const MILESTONE_NAMES = {
  'Milestone 1': 'Foundation & Infrastructure Setup',
  'Milestone 2': 'User Authentication & Onboarding',
  'Milestone 3': 'AI Curriculum Generation Engine',
  'Milestone 4': 'Core Learning Interface',
  'Milestone 5': 'Ms. Plumberry Voice Integration',
  'Milestone 6': 'Mastery Assessment System',
  'Milestone 7': 'Book Reader & Email System',
  'Milestone 8': 'MVP Polish & Testing',
  'Milestone 9': 'MVP Launch',
  'Milestone 10': 'Gamification System',
  'Milestone 11': 'Interactive Whiteboard',
  'Milestone 12': 'Advanced Learning Features',
  'Milestone 13': 'Phase 2 Polish & Testing',
  'Milestone 14': 'Phase 2 Public Launch',
};

// Validate environment variables
if (!LINEAR_API_KEY) {
  console.error('❌ Error: LINEAR_API_KEY not found in .env file');
  console.error('   Get your API key from: https://linear.app/settings/api');
  process.exit(1);
}

if (!LINEAR_TEAM_ID) {
  console.error('❌ Error: LINEAR_TEAM_ID not found in .env file');
  console.error('   Find your team ID in Linear settings or we can fetch it.');
  process.exit(1);
}

// Initialize Linear client
const linear = new LinearClient({ apiKey: LINEAR_API_KEY });

// Priority mapping (Linear uses 0-4, 0=no priority, 1=urgent, 2=high, 3=medium, 4=low)
const priorityMap = {
  '1': 2, // Priority 1 → High
  '2': 3, // Priority 2 → Medium
  '3': 4, // Priority 3 → Low
  '4': 4, // Priority 4 → Low
};

// State mapping
const stateMap = {
  'Backlog': 'backlog',
  'Todo': 'todo',
  'In Progress': 'in_progress',
  'Done': 'done',
  'Canceled': 'canceled',
};

// Parse estimate (convert "X days" or "X weeks" to number for Linear)
function parseEstimate(estimateStr) {
  if (!estimateStr) return undefined;

  const match = estimateStr.match(/(\d+)(?:-(\d+))?\s*(day|week)/i);
  if (!match) return undefined;

  const min = parseInt(match[1]);
  const max = match[2] ? parseInt(match[2]) : min;
  const unit = match[3].toLowerCase();

  // Convert to points (1 week = 5 points, 1 day = 1 point)
  const multiplier = unit === 'week' ? 5 : 1;
  return Math.round((min + max) / 2 * multiplier);
}

// Create or get label
async function getOrCreateLabel(teamId, labelName, color = '#6E56CF') {
  try {
    // Search for existing label
    const labels = await linear.issueLabels({
      filter: {
        team: { id: { eq: teamId } },
        name: { eq: labelName }
      }
    });

    if (labels.nodes.length > 0) {
      return labels.nodes[0].id;
    }

    // Create new label
    if (DRY_RUN) {
      console.log(`   [DRY RUN] Would create label: ${labelName}`);
      return `dry-run-label-${labelName}`;
    }

    const newLabel = await linear.createIssueLabel({
      teamId,
      name: labelName,
      color,
    });

    console.log(`   ✓ Created label: ${labelName}`);
    return newLabel.issueLabel.id;
  } catch (error) {
    console.error(`   ✗ Error creating label ${labelName}:`, error.message);
    return null;
  }
}

// Create or get milestone within a project
async function getOrCreateMilestone(projectId, milestoneName, milestoneIndex) {
  try {
    // Get the project
    const project = await linear.project(projectId);
    const milestones = await project.projectMilestones();

    // Search for existing milestone
    const existing = milestones.nodes.find(m => m.name === milestoneName);
    if (existing) {
      return existing.id;
    }

    // Create new milestone
    if (DRY_RUN) {
      console.log(`   [DRY RUN] Would create milestone: ${milestoneName}`);
      return `dry-run-milestone-${milestoneName}`;
    }

    // Calculate target date (each milestone is ~3-4 weeks)
    const weeksPerMilestone = milestoneIndex <= 8 ? 3 : 2.5; // Phase 1: 3 weeks, Phase 2: 2.5 weeks
    const startDate = new Date();
    startDate.setDate(startDate.getDate() + (milestoneIndex - 1) * weeksPerMilestone * 7);
    const targetDate = new Date(startDate);
    targetDate.setDate(targetDate.getDate() + weeksPerMilestone * 7);

    const newMilestone = await linear.createProjectMilestone({
      projectId,
      name: milestoneName,
      targetDate: targetDate.toISOString().split('T')[0], // YYYY-MM-DD format
    });

    console.log(`   ✓ Created milestone: ${milestoneName} (target: ${targetDate.toISOString().split('T')[0]})`);
    return newMilestone.projectMilestone.id;
  } catch (error) {
    console.error(`   ✗ Error creating milestone ${milestoneName}:`, error.message);
    return null;
  }
}

// Get workflow state ID by name
async function getWorkflowStateId(teamId, stateName) {
  try {
    const team = await linear.team(teamId);
    const states = await team.states();

    const stateType = stateMap[stateName] || 'backlog';
    const state = states.nodes.find(s => s.type === stateType);

    if (state) {
      return state.id;
    }

    // Fallback to first backlog state
    return states.nodes.find(s => s.type === 'backlog')?.id;
  } catch (error) {
    console.error(`   ✗ Error getting workflow state:`, error.message);
    return null;
  }
}

// Get existing parent project (learnMor)
async function getParentProject(teamId, projectName = 'learnMor') {
  try {
    const projects = await linear.projects({
      filter: {
        name: { eqIgnoreCase: projectName }
      }
    });

    if (projects.nodes.length > 0) {
      return projects.nodes[0].id;
    }

    console.log(`⚠️  Warning: Parent project "${projectName}" not found`);
    return null;
  } catch (error) {
    console.error(`   ✗ Error finding parent project:`, error.message);
    return null;
  }
}

// Create issue
async function createIssue(teamId, issueData, labelIds, projectId, projectMilestoneId, stateId) {
  try {
    if (DRY_RUN) {
      console.log(`   [DRY RUN] Would create issue: ${issueData.title}`);
      return { success: true };
    }

    const issueInput = {
      teamId,
      title: issueData.title,
      description: issueData.description,
      priority: priorityMap[issueData.priority] || 0,
      stateId,
      labelIds: labelIds.filter(id => id !== null),
    };

    // Assign to learnMor project
    if (projectId) {
      issueInput.projectId = projectId;
    }

    const estimate = parseEstimate(issueData.estimate);
    if (estimate) {
      issueInput.estimate = estimate;
    }

    const issueResult = await linear.createIssue(issueInput);
    const issue = await issueResult.issue;  // Must await the issue promise

    // Associate with project milestone (must be done after creation)
    if (projectMilestoneId && issue) {
      await linear.updateIssue(issue.id, {
        projectMilestoneId: projectMilestoneId
      });
    }

    return { success: true, issue };
  } catch (error) {
    console.error(`   ✗ Error creating issue "${issueData.title}":`, error.message);
    return { success: false, error: error.message };
  }
}

// Main import function
async function importToLinear() {
  console.log('🚀 learnMor Linear Import Script\n');

  if (DRY_RUN) {
    console.log('⚠️  DRY RUN MODE - No changes will be made\n');
  }

  // Verify Linear connection
  console.log('📡 Connecting to Linear...');
  try {
    const viewer = await linear.viewer;
    console.log(`✓ Connected as: ${viewer.name} (${viewer.email})\n`);
  } catch (error) {
    console.error('❌ Failed to connect to Linear:', error.message);
    process.exit(1);
  }

  // Verify team exists
  console.log('🔍 Verifying team...');
  try {
    const team = await linear.team(LINEAR_TEAM_ID);
    console.log(`✓ Found team: ${team.name}\n`);
  } catch (error) {
    console.error('❌ Team not found. Please check your LINEAR_TEAM_ID');
    process.exit(1);
  }

  // Read and parse CSV
  console.log('📄 Reading CSV file...');
  let records;
  try {
    const csvContent = fs.readFileSync(CSV_FILE, 'utf-8');
    records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    // Filter by milestone if specified
    if (MILESTONE_FILTER) {
      const totalRecords = records.length;
      records = records.filter(r => r.Milestone === MILESTONE_FILTER);
      console.log(`✓ Found ${records.length} issues for "${MILESTONE_FILTER}" (${totalRecords} total in CSV)\n`);
    } else {
      console.log(`✓ Found ${records.length} issues to import\n`);
    }
  } catch (error) {
    console.error('❌ Failed to read CSV file:', error.message);
    process.exit(1);
  }

  // Get default workflow state
  console.log('🔧 Getting workflow states...');
  const defaultStateId = await getWorkflowStateId(LINEAR_TEAM_ID, 'Backlog');
  console.log(`✓ Default state ID: ${defaultStateId}\n`);

  // Get parent project (learnMor)
  console.log('🔍 Finding parent project "learnMor"...');
  const parentProjectId = await getParentProject(LINEAR_TEAM_ID, 'learnMor');
  if (parentProjectId) {
    console.log(`✓ Found parent project: learnMor\n`);
  } else {
    console.log(`⚠️  Parent project "learnMor" not found - issues will only be assigned to milestones\n`);
  }

  // Process milestones (create within learnMor project)
  console.log('📊 Processing milestones in learnMor project...');
  const milestones = [...new Set(records.map(r => r.Milestone).filter(Boolean))];
  const milestoneMap = {};

  if (!parentProjectId) {
    console.error('❌ Error: learnMor project not found. Cannot create milestones.');
    process.exit(1);
  }

  for (let i = 0; i < milestones.length; i++) {
    const milestoneName = milestones[i];
    const milestoneIndex = parseInt(milestoneName.match(/\d+/)?.[0]) || i + 1;
    const descriptiveName = MILESTONE_NAMES[milestoneName] || milestoneName;
    const milestoneId = await getOrCreateMilestone(parentProjectId, descriptiveName, milestoneIndex);
    if (milestoneId) {
      milestoneMap[milestoneName] = milestoneId;
    }
  }
  console.log(`✓ Processed ${Object.keys(milestoneMap).length} milestones\n`);

  // Process labels
  console.log('🏷️  Processing labels...');
  const allLabels = new Set();
  records.forEach(r => {
    if (r.Labels) {
      r.Labels.split(',').forEach(label => allLabels.add(label.trim()));
    }
  });

  const labelMap = {};
  const labelColors = {
    'infrastructure': '#4F46E5',
    'backend': '#10B981',
    'frontend': '#3B82F6',
    'ai': '#8B5CF6',
    'ui': '#EC4899',
    'database': '#059669',
    'auth': '#DC2626',
    'security': '#DC2626',
    'testing': '#F59E0B',
    'qa': '#F59E0B',
    'performance': '#14B8A6',
    'optimization': '#14B8A6',
    'accessibility': '#6366F1',
    'a11y': '#6366F1',
    'documentation': '#6B7280',
    'devops': '#0EA5E9',
    'deployment': '#0EA5E9',
    'phase-1': '#8B5CF6',
    'phase-2': '#EC4899',
  };

  for (const labelName of allLabels) {
    const color = labelColors[labelName] || '#6E56CF';
    const labelId = await getOrCreateLabel(LINEAR_TEAM_ID, labelName, color);
    if (labelId) {
      labelMap[labelName] = labelId;
    }
  }
  console.log(`✓ Processed ${Object.keys(labelMap).length} labels\n`);

  // Create issues
  console.log('📝 Creating issues...\n');
  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < records.length; i++) {
    const record = records[i];
    const progress = `[${i + 1}/${records.length}]`;

    console.log(`${progress} ${record.Title}`);

    // Parse labels
    const labelIds = record.Labels
      ? record.Labels.split(',').map(l => labelMap[l.trim()]).filter(Boolean)
      : [];

    // Get project milestone ID
    const projectMilestoneId = record.Milestone ? milestoneMap[record.Milestone] : null;

    // Get state ID
    const stateId = record.Status
      ? await getWorkflowStateId(LINEAR_TEAM_ID, record.Status)
      : defaultStateId;

    // Create issue
    const result = await createIssue(
      LINEAR_TEAM_ID,
      {
        title: record.Title,
        description: record.Description,
        priority: record.Priority,
        estimate: record.Estimate,
      },
      labelIds,
      parentProjectId, // Assign to learnMor project
      projectMilestoneId, // Assign to milestone within project
      stateId
    );

    if (result.success) {
      successCount++;
      if (!DRY_RUN) {
        console.log(`   ✓ Created: ${result.issue.identifier}`);
      }
    } else {
      errorCount++;
    }

    // Rate limiting: wait 100ms between requests
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('✨ Import Complete!\n');
  console.log(`Total issues:    ${records.length}`);
  console.log(`✓ Successful:    ${successCount}`);
  console.log(`✗ Errors:        ${errorCount}`);
  console.log(`📊 Milestones:   ${Object.keys(milestoneMap).length}`);
  console.log(`🏷️  Labels:       ${Object.keys(labelMap).length}`);
  console.log('='.repeat(60));

  if (DRY_RUN) {
    console.log('\n⚠️  This was a DRY RUN. Set DRY_RUN=false in .env to actually import.');
  } else {
    console.log('\n🎉 All issues have been imported to Linear!');
    console.log(`   View your project: https://linear.app/team/${LINEAR_TEAM_ID}/project/learnmor`);
  }
}

// Run the import
importToLinear().catch(error => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});
