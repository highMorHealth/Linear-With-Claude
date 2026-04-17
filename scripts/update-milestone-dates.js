#!/usr/bin/env node

/**
 * Update milestone target dates in Linear
 */

import { LinearClient } from '@linear/sdk';
import dotenv from 'dotenv';

dotenv.config();

const LINEAR_API_KEY = process.env.LINEAR_API_KEY;
const linear = new LinearClient({ apiKey: LINEAR_API_KEY });

// Milestone target dates (end dates)
const MILESTONE_DATES = {
  'Foundation & Infrastructure Setup': '2026-04-17',
  'User Authentication & Onboarding': '2026-04-22',
  'AI Curriculum Generation Engine': '2026-04-27',
  'Core Learning Interface': '2026-05-02',
  'Ms. Plumberry Voice Integration': '2026-05-07',
  'Mastery Assessment System': '2026-05-12',
  'Book Reader & Email System': '2026-05-17',
  'MVP Polish & Testing': '2026-05-22',
  'MVP Launch': '2026-05-25',
  'Gamification System': '2026-05-28',
  'Interactive Whiteboard': '2026-06-02',
  'Advanced Learning Features': '2026-06-07',
  'Phase 2 Polish & Testing': '2026-06-10',
  'Phase 2 Public Launch': '2026-06-15',
};

async function updateMilestoneDates() {
  console.log('📅 Updating milestone target dates...\n');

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

  console.log(`✓ Found project: ${project.name}\n`);

  // Get all project milestones
  console.log('📊 Getting project milestones...');
  const milestones = await project.projectMilestones();
  console.log(`✓ Found ${milestones.nodes.length} milestones\n`);

  // Update each milestone
  console.log('📅 Updating milestone dates...\n');
  let updateCount = 0;
  let errorCount = 0;

  for (const milestone of milestones.nodes) {
    const targetDate = MILESTONE_DATES[milestone.name];

    if (!targetDate) {
      console.log(`⚠️  ${milestone.name}: No target date defined (skipping)`);
      continue;
    }

    try {
      await linear.updateProjectMilestone(milestone.id, {
        targetDate: targetDate
      });
      console.log(`✓ ${milestone.name}: ${targetDate}`);
      updateCount++;

      // Rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      console.error(`✗ ${milestone.name}: ${error.message}`);
      errorCount++;
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('✨ UPDATE COMPLETE!\n');
  console.log(`Total milestones:    ${milestones.nodes.length}`);
  console.log(`✓ Updated:           ${updateCount}`);
  console.log(`✗ Errors:            ${errorCount}`);
  console.log('='.repeat(60));
  console.log('\n📅 All milestones scheduled from April 15 to June 15, 2026!');
}

updateMilestoneDates().catch(error => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});
