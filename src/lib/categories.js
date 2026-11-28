/**
 * Official Teer Competition Categories Definition & Database Sync
 * Canonical source of truth for TeerResult2
 */

export const OFFICIAL_CATEGORIES = [
  {
    id: 'shillong-teer',
    name: 'Shillong Teer',
    slug: 'shillong-teer',
    location: 'Polo Grounds, Shillong, Meghalaya',
    round1Time: '03:45 PM',
    round2Time: '04:45 PM',
    description: 'Official Khasi Hills Archery Sports Association daily competition results.',
    order: 1,
    isActive: true,
  },
  {
    id: 'khanapara-teer',
    name: 'Khanapara Teer',
    slug: 'khanapara-teer',
    location: 'Ri-Bhoi District, Assam/Meghalaya Border',
    round1Time: '04:10 PM',
    round2Time: '04:45 PM',
    description: 'Daily Guwahati / Khanapara traditional archery outcome.',
    order: 2,
    isActive: true,
  },
  {
    id: 'juwai-teer',
    name: 'Juwai Teer',
    slug: 'juwai-teer',
    location: 'Jowai, West Jaintia Hills, Meghalaya',
    round1Time: '02:05 PM',
    round2Time: '02:45 PM',
    description: 'West Jaintia Hills afternoon archery session results.',
    order: 3,
    isActive: true,
  },
  {
    id: 'shillong-night-teer',
    name: 'Shillong Night Teer',
    slug: 'shillong-night-teer',
    location: 'Polo Grounds / Authorized Club (Night Session)',
    round1Time: '10:15 PM',
    round2Time: '11:15 PM',
    description: 'Night edition archery session outcome in Meghalaya.',
    order: 4,
    isActive: true,
  },
  {
    id: 'shillong-morning-teer',
    name: 'Shillong Morning Teer',
    slug: 'shillong-morning-teer',
    location: 'Polo Grounds / Morning Session, Shillong, Meghalaya',
    round1Time: '10:30 AM',
    round2Time: '11:30 AM',
    description: 'Daily morning edition traditional archery session results for Shillong.',
    order: 5,
    isActive: true,
  },
  {
    id: 'welcome-morning-teer',
    name: 'Welcome Morning Teer',
    slug: 'welcome-morning-teer',
    location: 'Meghalaya / Assam Border Morning Archery Club',
    round1Time: '10:30 AM',
    round2Time: '11:30 AM',
    description: 'Welcome Morning traditional archery morning round results.',
    order: 6,
    isActive: true,
  },
];

/**
 * Resolves any category input (slug, legacy identifier with cat_ prefix, full name, or variants)
 * to the project's canonical slug.
 *
 * Examples:
 *   'cat_khanapara_teer' -> 'khanapara-teer'
 *   'cat-khanapara-teer' -> 'khanapara-teer'
 *   'Khanapara Teer'     -> 'khanapara-teer'
 *   'khanapara'          -> 'khanapara-teer'
 *   'shillong-teer'      -> 'shillong-teer'
 */
export function resolveCanonicalCategorySlug(input) {
  if (!input || typeof input !== 'string') return '';
  let s = input.trim().toLowerCase();
  if (s.startsWith('cat_')) s = s.slice(4);
  if (s.startsWith('cat-')) s = s.slice(4);
  s = s.replace(/[_\s]+/g, '-');

  const CANONICAL_MAP = {
    'shillong': 'shillong-teer',
    'shillong-teer': 'shillong-teer',
    'khanapara': 'khanapara-teer',
    'khanapara-teer': 'khanapara-teer',
    'juwai': 'juwai-teer',
    'juwai-teer': 'juwai-teer',
    'night': 'shillong-night-teer',
    'night-teer': 'shillong-night-teer',
    'shillong-night': 'shillong-night-teer',
    'shillong-night-teer': 'shillong-night-teer',
    'shillong-morning': 'shillong-morning-teer',
    'shillong-morning-teer': 'shillong-morning-teer',
    'morning': 'shillong-morning-teer',
    'morning-teer': 'shillong-morning-teer',
    'welcome': 'welcome-morning-teer',
    'welcome-teer': 'welcome-morning-teer',
    'welcome-morning': 'welcome-morning-teer',
    'welcome-morning-teer': 'welcome-morning-teer',
  };

  return CANONICAL_MAP[s] || s;
}

/**
 * Ensures all six official competition categories exist in the database.
 * Uses slug uniqueness to update or insert without creating duplicates.
 * Preserves existing database IDs (e.g. existing CUIDs or customized IDs).
 */
export async function ensureOfficialCategories(client) {
  if (!client || !client.gameCategory) return OFFICIAL_CATEGORIES;

  const synced = [];
  for (const cat of OFFICIAL_CATEGORIES) {
    try {
      // Search by slug, name, or id to avoid duplicate name constraint violations
      const existing = await client.gameCategory.findFirst({
        where: {
          OR: [
            { slug: cat.slug },
            { name: cat.name },
            { id: cat.id },
          ],
        },
      });

      if (existing) {
        const updated = await client.gameCategory.update({
          where: { id: existing.id },
          data: {
            name: cat.name,
            slug: cat.slug,
            location: cat.location,
            round1Time: cat.round1Time,
            round2Time: cat.round2Time,
            description: cat.description,
            order: cat.order,
            isActive: true,
          },
        });
        synced.push(updated);
      } else {
        const created = await client.gameCategory.create({
          data: {
            id: cat.slug,
            name: cat.name,
            slug: cat.slug,
            location: cat.location,
            round1Time: cat.round1Time,
            round2Time: cat.round2Time,
            description: cat.description,
            order: cat.order,
            isActive: true,
          },
        });
        synced.push(created);
      }
    } catch (err) {
      console.warn(`[ensureOfficialCategories] Error syncing ${cat.slug}:`, err.message || err);
    }
  }

  return synced.length > 0 ? synced : OFFICIAL_CATEGORIES;
}


/**
 * Inserts any missing canonical categories without modifying existing rows.
 * Safe to run repeatedly in production: duplicate IDs/names/slugs are skipped,
 * and existing results/category settings are left untouched.
 */
export async function ensureMissingOfficialCategories(client) {
  if (!client?.gameCategory) return OFFICIAL_CATEGORIES;

  try {
    await client.gameCategory.createMany({
      data: OFFICIAL_CATEGORIES.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        location: cat.location,
        round1Time: cat.round1Time,
        round2Time: cat.round2Time,
        description: cat.description,
        order: cat.order,
        isActive: true,
      })),
      skipDuplicates: true,
    });
  } catch (err) {
    // Do not break page rendering if the DB adapter does not support createMany
    // or a concurrent request inserts the same canonical records.
    console.warn('[ensureMissingOfficialCategories] Safe insert skipped:', err.message || err);
  }

  return client.gameCategory.findMany({
    where: { isActive: true },
    orderBy: { order: 'asc' },
  });
}

/**
 * Fetches active categories from the database, auto-seeding if empty.
 * Returns canonical list if database is unreachable.
 */
export async function getOfficialCategories(client) {
  try {
    if (!client || !client.gameCategory) {
      return OFFICIAL_CATEGORIES;
    }

    // Fill missing canonical categories even when some older categories already exist.
    // This is insert-only and does not overwrite existing category or result data.
    let categories = await ensureMissingOfficialCategories(client);

    if (!categories || categories.length === 0) {
      categories = await ensureOfficialCategories(client);
    }

    return categories;
  } catch (err) {
    console.warn('[getOfficialCategories] Database query failed, using canonical categories:', err.message || err);
    return OFFICIAL_CATEGORIES;
  }
}
