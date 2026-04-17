#!/usr/bin/env node

/**
 * Verify which issues from CSV were actually created
 */

import { LinearClient } from '@linear/sdk';
import fs from 'fs';
import { parse } from 'csv-parse/sync';
import dotenv from 'dotenv';

dotenv.config();

const LINEAR_API_KEY = process.env.LINEAR_API_KEY;
const LINEAR_TEAM_ID = process.env.LINEAR_TEAM_ID;
const CSV_FILE = './linear-import.csv';

const linear = new LinearClient({ apiKey: LINEAR_API_KEY });

async function verifyImport() {
  console.log('🔍 Verifying import status...\n');

  // Read CSV
  const csvContent = fs.readFileSync(CSV_FILE, 'utf-8');
  const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  console.log(`📄 CSV has ${records.length} issues\n`);

  // Get all issues in team
  const issues = await linear.issues({
    filter: {
      team: { id: { eq: LINEAR_TEAM_ID } }
    }
  });

  console.log(`📋 Linear has ${issues.nodes.length} total issues in team\n`);

  // Create a map of existing issue titles
  const existingTitles = new Set(issues.nodes.map(i => i.title));

  // Check which CSV issues exist
  let foundCount = 0;
  let missingCount = 0;
  const missingIssues = [];

  records.forEach((record, index) => {
    if (existingTitles.has(record.Title)) {
      foundCount++;
    } else {
      missingCount++;
      missingIssues.push(`[${index + 1}] ${record.Title} (${record.Milestone})`);
    }
  });

  console.log('='.repeat(60));
  console.log(`✓ Found in Linear:     ${foundCount}/${records.length}`);
  console.log(`✗ Missing from Linear: ${missingCount}/${records.length}`);
  console.log('='.repeat(60));

  if (missingIssues.length > 0) {
    console.log('\nMissing issues:');
    missingIssues.slice(0, 20).forEach(issue => {
      console.log(`   ${issue}`);
    });

    if (missingIssues.length > 20) {
      console.log(`   ... and ${missingIssues.length - 20} more`);
    }
  }
}

verifyImport().catch(error => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});
