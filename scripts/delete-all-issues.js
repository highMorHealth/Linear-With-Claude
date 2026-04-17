#!/usr/bin/env node

/**
 * Delete ALL issues from learnMor project (keeping milestones)
 */

import { LinearClient } from '@linear/sdk';
import dotenv from 'dotenv';

dotenv.config();

const LINEAR_API_KEY = process.env.LINEAR_API_KEY;
const linear = new LinearClient({ apiKey: LINEAR_API_KEY });

async function deleteAllIssues() {
  console.log('🗑️  Deleting ALL issues from learnMor project...\n');

  // Get learnMor project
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

  // Get all issues in the project
  console.log('📋 Fetching all issues...');
  const allIssues = await linear.issues({
    filter: {
      project: { id: { eq: project.id } }
    },
    first: 250
  });

  console.log(`✓ Found ${allIssues.nodes.length} issues to delete\n`);

  if (allIssues.nodes.length === 0) {
    console.log('✓ No issues to delete!');
    return;
  }

  // Delete all issues
  console.log('🗑️  Deleting issues...\n');
  let deleteCount = 0;
  let errorCount = 0;

  for (const issue of allIssues.nodes) {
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
  console.log('✨ DELETION COMPLETE!\n');
  console.log(`Total issues:        ${allIssues.nodes.length}`);
  console.log(`✓ Deleted:           ${deleteCount}`);
  console.log(`✗ Errors:            ${errorCount}`);
  console.log('='.repeat(60));
  console.log('\n⚠️  Milestones are preserved and ready for re-import!');
}

deleteAllIssues().catch(error => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});
