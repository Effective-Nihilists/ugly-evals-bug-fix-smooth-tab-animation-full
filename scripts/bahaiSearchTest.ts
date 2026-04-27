// @ts-nocheck
/* eslint-disable */
/**
 * Bahai Search Test
 *
 * Lifted from monolith admin/bahaiSearchTest.ts.
 * Imports are stubbed/redirected for standalone use in bahai-app.
 */

import { collections } from '../shared/collections';

// --- Stubs for monolith imports ---
const db = null as any;
const fileSearch = (() => { throw new Error('fileSearch not available in standalone mode'); }) as any;
const runWithContext = async (_ctx: unknown, fn: () => Promise<unknown>) => fn();
type FileSearchResult = Record<string, unknown>;
const isDefined = <T>(v: T | null | undefined): v is T => v != null;
interface TestQuery {
  name: string;
  query: string;
  authorFilter?: 'bahaullah' | 'bab' | 'abdulbaha' | 'shoghieffendi' | 'uhj';
  categoryFilter?: 'scripture' | 'prayer' | 'guidance';
  expectedMinResults: number;
}

const TEST_QUERIES: TestQuery[] = [
  {
    name: 'Unity of mankind',
    query: 'unity of mankind',
    expectedMinResults: 3,
  },
  {
    name: 'Prayer and devotion',
    query: 'prayer and devotion',
    expectedMinResults: 3,
  },
  {
    name: 'Justice and equity',
    query: 'justice and equity',
    expectedMinResults: 3,
  },
  {
    name: 'Education of children',
    query: 'education of children',
    expectedMinResults: 3,
  },
  {
    name: 'Bahaullah scripture filter',
    query: 'love and fellowship',
    authorFilter: 'bahaullah',
    expectedMinResults: 2,
  },
  {
    name: 'Prayers category filter',
    query: 'healing',
    categoryFilter: 'prayer',
    expectedMinResults: 2,
  },
  {
    name: 'Oneness of God',
    query: 'oneness of God',
    expectedMinResults: 3,
  },
  {
    name: 'Consultation',
    query: 'consultation and decision making',
    expectedMinResults: 2,
  },
  {
    name: 'Vague: hello',
    query: 'hello',
    expectedMinResults: 1,
  },
  {
    name: 'Vague: stuff',
    query: 'stuff',
    expectedMinResults: 1,
  },
];

const MIN_TEXT_LENGTH = 30;
const MIN_WORD_COUNT = 5;
const MIN_SCORE_THRESHOLD = 0.3;

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
}

function isGarbageText(text: string): string | null {
  if (text.length < MIN_TEXT_LENGTH) {
    return `Too short (${text.length} chars, minimum ${MIN_TEXT_LENGTH})`;
  }

  const words = countWords(text);
  if (words < MIN_WORD_COUNT) {
    return `Too few words (${words}, minimum ${MIN_WORD_COUNT})`;
  }

  // Check if mostly numbers
  const numericChars = (text.match(/\d/g) ?? []).length;
  const alphaChars = (text.match(/[a-zA-Z]/g) ?? []).length;
  if (alphaChars > 0 && numericChars / alphaChars > 2) {
    return `Mostly numeric (${numericChars} digits vs ${alphaChars} alpha chars)`;
  }

  // Check if text has no alphabetic characters at all
  if (alphaChars === 0) {
    return 'No alphabetic characters found';
  }

  // Check for repetitive single-character "words"
  const wordList = text.trim().split(/\s+/);
  const singleCharWords = wordList.filter((w) => w.length === 1).length;
  if (wordList.length > 3 && singleCharWords / wordList.length > 0.5) {
    return `Mostly single-character tokens (${singleCharWords}/${wordList.length})`;
  }

  return null;
}

function validateResult(result: FileSearchResult, index: number): string[] {
  const issues: string[] = [];

  // Check text quality
  const garbageReason = isGarbageText(result.text);
  if (isDefined(garbageReason)) {
    issues.push(`  Result ${index}: BAD TEXT — ${garbageReason}`);
    issues.push(`    Preview: "${result.text.slice(0, 100)}..."`);
  }

  // Check score
  if (result.score < MIN_SCORE_THRESHOLD) {
    issues.push(
      `  Result ${index}: LOW SCORE — ${result.score.toFixed(
        4,
      )} (threshold: ${MIN_SCORE_THRESHOLD})`,
    );
  }

  // Check metadata is populated
  if (!result.fileId || result.fileId.length === 0) {
    issues.push(`  Result ${index}: Missing fileId`);
  }
  if (result.tags.length === 0) {
    issues.push(`  Result ${index}: Missing tags`);
  }

  return issues;
}

export async function bahaiSearchTest(): Promise<void> {
  await runWithContext(
    { userId: null, sessionId: 'admin', disableTracking: true },
    async () => {
      // First check that we have embedded data
      const bahaiFragments = await db.getDocs(collections.fileFragment, {
        tags: ['bahai'],
      });
      const bahaiFragmentCount = bahaiFragments.length;

      console.log(
        `\nFound ${bahaiFragmentCount} Bahai fragments in database\n`,
      );
      if (bahaiFragmentCount === 0) {
        console.error(
          'ERROR: No Bahai fragments found. Run --bahaiEmbed first.',
        );
        return;
      }

      let totalTests = 0;
      let passedTests = 0;
      let failedTests = 0;
      const allIssues: string[] = [];

      for (const testQuery of TEST_QUERIES) {
        totalTests++;
        console.log(`--- Test: ${testQuery.name} ---`);
        console.log(`  Query: "${testQuery.query}"`);
        if (isDefined(testQuery.authorFilter)) {
          console.log(`  Author filter: ${testQuery.authorFilter}`);
        }
        if (isDefined(testQuery.categoryFilter)) {
          console.log(`  Category filter: ${testQuery.categoryFilter}`);
        }

        try {
          const tags = ['bahai'];
          if (isDefined(testQuery.authorFilter)) {
            tags.push(testQuery.authorFilter);
          }
          if (isDefined(testQuery.categoryFilter)) {
            tags.push(testQuery.categoryFilter);
          }

          const output = await fileSearch(
            { query: testQuery.query, tags, topK: 5 },
            'admin-test',
          );

          const { results } = output;
          console.log(`  Results returned: ${results.length}`);

          // Check minimum result count
          if (results.length < testQuery.expectedMinResults) {
            const msg = `FAIL: Expected at least ${testQuery.expectedMinResults} results, got ${results.length}`;
            console.log(`  ${msg}`);
            allIssues.push(`[${testQuery.name}] ${msg}`);
            failedTests++;
            continue;
          }

          // Validate each result
          let queryIssues: string[] = [];
          for (let i = 0; i < results.length; i++) {
            const result = results[i]!;
            const issues = validateResult(result, i);
            queryIssues = queryIssues.concat(issues);
          }

          // Check for duplicate texts
          const textSet = new Set<string>();
          for (const result of results) {
            if (textSet.has(result.text)) {
              queryIssues.push(
                `  DUPLICATE TEXT found: "${result.text.slice(0, 80)}..."`,
              );
            }
            textSet.add(result.text);
          }

          // Print top 3 results as preview
          const previewCount = Math.min(3, results.length);
          for (let i = 0; i < previewCount; i++) {
            const r = results[i]!;
            const preview = r.text.slice(0, 120).replace(/\n/g, ' ');
            console.log(
              `  [${i}] score=${r.score.toFixed(4)} tags=${JSON.stringify(
                r.tags,
              )}`,
            );
            console.log(`      "${preview}..."`);
          }

          if (queryIssues.length === 0) {
            console.log(`  PASS`);
            passedTests++;
          } else {
            console.log(`  ISSUES:`);
            for (const issue of queryIssues) {
              console.log(issue);
            }
            allIssues.push(
              `[${testQuery.name}] ${queryIssues.length} issue(s)`,
              ...queryIssues,
            );
            failedTests++;
          }
        } catch (error) {
          const msg = `ERROR: ${(error as Error).message}`;
          console.log(`  ${msg}`);
          allIssues.push(`[${testQuery.name}] ${msg}`);
          failedTests++;
        }

        console.log('');
      }

      // Summary
      console.log('=========================================================');
      console.log(`BAHAI SEARCH TEST SUMMARY`);
      console.log(`  Total:  ${totalTests}`);
      console.log(`  Passed: ${passedTests}`);
      console.log(`  Failed: ${failedTests}`);
      console.log('=========================================================');

      if (allIssues.length > 0) {
        console.log('\nAll issues:');
        for (const issue of allIssues) {
          console.log(`  ${issue}`);
        }
      }
    },
  );
}
