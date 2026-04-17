#!/usr/bin/env node

/**
 * Delete duplicate issues, keeping only the oldest version of each
 */

import { LinearClient } from '@linear/sdk';
import dotenv from 'dotenv';

dotenv.config();

const LINEAR_API_KEY = process.env.LINEAR_API_KEY;
const LINEAR_TEAM_ID = process.env.LINEAR_TEAM_ID;

const linear = new LinearClient({ apiKey: LINEAR_API_KEY });

async function deleteDuplicates() {
  console.log('🔍 Finding and deleting duplicate issues...\n');

  // Get learnMor project ONLY
  console.log('📁 Finding learnMor project...');
  const projects = await linear.projects({
    filter: {
      name: { eqIgnoreCase: 'learnMor' }
    }
  });
  const project = projects.nodes[0];

  if (!project) {
    console.error('❌ Error: learnMor project not found!');
    process.exit(1);
  }

  console.log(`✓ Found project: ${project.name} (ID: ${project.id})\n`);

  // Get all issues ONLY from learnMor project (not from other projects)
  console.log('📋 Fetching ALL issues from learnMor project ONLY...');
  console.log(`   Filtering by project ID: ${project.id}\n`);
  const allIssues = await linear.issues({
    filter: {
      project: { id: { eq: project.id } }
    },
    first: 250
  });
  console.log(`✓ Found ${allIssues.nodes.length} total issues in learnMor project\n`);
  console.log('✓ All fetched issues are from learnMor project (filtered by project ID)\n');

  // Group issues by title
  const issuesByTitle = {};
  allIssues.nodes.forEach(issue => {
    if (!issuesByTitle[issue.title]) {
      issuesByTitle[issue.title] = [];
    }
    issuesByTitle[issue.title].push({
      id: issue.id,
      identifier: issue.identifier,
      title: issue.title,
      createdAt: issue.createdAt
    });
  });

  // Find duplicates
  const duplicates = Object.entries(issuesByTitle)
    .filter(([title, issues]) => issues.length > 1);

  console.log('='.repeat(60));
  console.log(`🔍 DUPLICATE ANALYSIS\n`);
  console.log(`Total unique titles: ${Object.keys(issuesByTitle).length}`);
  console.log(`Titles with duplicates: ${duplicates.length}`);
  console.log(`Total issues: ${allIssues.nodes.length}`);
  console.log('='.repeat(60));

  if (duplicates.length === 0) {
    console.log('\n✓ No duplicates found!');
    return;
  }

  console.log('\n📋 DUPLICATES FOUND:\n');
  const toDelete = [];

  duplicates.forEach(([title, issues]) => {
    // Sort by creation date (oldest first)
    const sorted = issues.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    console.log(`"${title}" (${issues.length} copies)`);
    sorted.forEach((issue, index) => {
      const label = index === 0 ? 'KEEP  ' : 'DELETE';
      const date = new Date(issue.createdAt).toISOString().split('T')[0];
      console.log(`   [${label}] ${issue.identifier} (created ${date})`);

      // Add all but the first (oldest) to deletion list
      if (index > 0) {
        toDelete.push(issue);
      }
    });
    console.log('');
  });

  console.log('='.repeat(60));
  console.log(`📝 Issues to delete: ${toDelete.length}\n`);

  // Confirm deletion
  console.log('🗑️  Deleting duplicate issues...\n');
  let deleteCount = 0;
  let errorCount = 0;

  for (const issue of toDelete) {
    try {
      await linear.deleteIssue(issue.id);
      console.log(`✓ Deleted ${issue.identifier}: ${issue.title}`);
      deleteCount++;

      // Rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      console.error(`✗ Error deleting ${issue.identifier}: ${error.message}`);
      errorCount++;
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('✨ CLEANUP COMPLETE!\n');
  console.log(`Total issues before:     ${allIssues.nodes.length}`);
  console.log(`Duplicates deleted:      ${deleteCount}`);
  console.log(`Errors:                  ${errorCount}`);
  console.log(`Issues remaining:        ${allIssues.nodes.length - deleteCount}`);
  console.log(`Expected unique issues:  ${Object.keys(issuesByTitle).length}`);
  console.log('='.repeat(60));
}

deleteDuplicates().catch(error => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});
