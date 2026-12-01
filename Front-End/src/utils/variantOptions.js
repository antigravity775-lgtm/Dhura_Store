/**
 * SHEIN-style variant option helpers.
 * Option groups come from VARIANT/BOTH category attributes present on variants.
 * Selection state: { [categoryAttributeId]: string }
 */

function attrIdOf(entry) {
  return entry?.categoryAttributeId || entry?.categoryAttribute?.id || null;
}

function attrMeta(entry) {
  return entry?.categoryAttribute || null;
}

function normalizeValue(value) {
  if (value == null) return '';
  return String(value).trim();
}

function parseOptionsList(options) {
  if (!options) return [];
  if (Array.isArray(options)) return options.map((o) => String(o).trim()).filter(Boolean);
  try {
    const parsed = JSON.parse(options);
    if (Array.isArray(parsed)) return parsed.map((o) => String(o).trim()).filter(Boolean);
  } catch {
    /* comma-separated */
  }
  return String(options).split(',').map((s) => s.trim()).filter(Boolean);
}

/** Stable key for a selection map (sorted attr ids). */
export function selectionKey(selection = {}) {
  return Object.keys(selection)
    .sort()
    .map((id) => `${id}=${normalizeValue(selection[id])}`)
    .join('|');
}

/** Map a variant's attributes array → { [categoryAttributeId]: value }. */
export function getVariantSelectionMap(variant) {
  const map = {};
  (variant?.attributes || []).forEach((entry) => {
    const id = attrIdOf(entry);
    if (!id) return;
    const value = normalizeValue(entry.value);
    if (!value) return;
    map[id] = value;
  });
  return map;
}

/** Human labels: { Color: "Black", Size: "50ml" }. */
export function getVariantOptionsLabelMap(variant) {
  const map = {};
  (variant?.attributes || []).forEach((entry) => {
    const name = attrMeta(entry)?.name || entry.name;
    const value = normalizeValue(entry.value);
    if (!name || !value) return;
    map[name] = value;
  });
  return map;
}

export function formatVariantLabel(variant, fallback = 'متغير') {
  const labels = getVariantOptionsLabelMap(variant);
  const joined = Object.values(labels).filter(Boolean).join(' · ');
  if (joined) return joined;
  return variant?.sku || fallback;
}

/**
 * Build option groups from category VARIANT attrs + values that appear on variants
 * (or from admin selectedValues when generating).
 *
 * @param {Array} categoryAttrs - CategoryAttribute rows (VARIANT/BOTH preferred)
 * @param {Array} variants - ProductVariant rows with attributes[]
 * @param {Object} [selectedValuesByAttr] - admin: { [attrId]: string[] } of enabled values
 */
export function buildOptionGroups(categoryAttrs = [], variants = [], selectedValuesByAttr = null) {
  const variantScoped = (categoryAttrs || []).filter((a) => {
    const scope = a.scope || a.categoryAttribute?.scope;
    return !scope || scope === 'VARIANT' || scope === 'BOTH';
  });

  const groupsFromAttrs = variantScoped
    .slice()
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((attr) => {
      const id = String(attr.id);
      const catalogOptions = parseOptionsList(attr.options);
      let values = [];

      if (selectedValuesByAttr && selectedValuesByAttr[id]) {
        values = [...selectedValuesByAttr[id]];
      } else {
        const seen = new Set();
        (variants || []).forEach((v) => {
          const sel = getVariantSelectionMap(v);
          const val = sel[id];
          if (val && !seen.has(val)) {
            seen.add(val);
            values.push(val);
          }
        });
        if (values.length === 0 && catalogOptions.length > 0) {
          values = [...catalogOptions];
        }
      }

      // Prefer catalog order, then extras
      if (catalogOptions.length > 0) {
        const extras = values.filter((v) => !catalogOptions.includes(v));
        values = [...catalogOptions.filter((v) => values.includes(v)), ...extras];
      }

      return {
        id,
        name: attr.name || 'خيار',
        slug: attr.slug || id,
        sortOrder: attr.sortOrder ?? 0,
        type: attr.type || 'SELECT',
        options: catalogOptions,
        values,
      };
    })
    .filter((g) => g.values.length > 0);

  // Fallback: derive groups purely from variant attribute payloads when category attrs missing
  if (groupsFromAttrs.length === 0 && (variants || []).length > 0) {
    const byId = new Map();
    (variants || []).forEach((v) => {
      (v.attributes || []).forEach((entry) => {
        const id = attrIdOf(entry);
        if (!id) return;
        const meta = attrMeta(entry) || {};
        if (!byId.has(id)) {
          byId.set(id, {
            id: String(id),
            name: meta.name || 'خيار',
            slug: meta.slug || String(id),
            sortOrder: meta.sortOrder ?? 0,
            type: meta.type || 'SELECT',
            options: [],
            values: [],
            _seen: new Set(),
          });
        }
        const g = byId.get(id);
        const val = normalizeValue(entry.value);
        if (val && !g._seen.has(val)) {
          g._seen.add(val);
          g.values.push(val);
        }
      });
    });
    return [...byId.values()]
      .map(({ _seen, ...g }) => g)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  return groupsFromAttrs;
}

/** Cartesian product of selected values per group → array of selection maps. */
export function cartesianSelections(groups = []) {
  const usable = (groups || []).filter((g) => (g.values || []).length > 0);
  if (usable.length === 0) return [];

  return usable.reduce((acc, group) => {
    const next = [];
    const values = group.values;
    if (acc.length === 0) {
      values.forEach((value) => {
        next.push({ [group.id]: normalizeValue(value) });
      });
      return next;
    }
    acc.forEach((prev) => {
      values.forEach((value) => {
        next.push({ ...prev, [group.id]: normalizeValue(value) });
      });
    });
    return next;
  }, []);
}

export function isSelectionComplete(optionGroups = [], optionSelections = {}) {
  if (!optionGroups.length) return false;
  return optionGroups.every((g) => {
    const v = normalizeValue(optionSelections[g.id]);
    return Boolean(v);
  });
}

/**
 * Find the variant whose attributes match the selection map exactly
 * for all option group ids (extra attrs ignored).
 */
export function findMatchingVariant(variants = [], optionSelections = {}, optionGroups = null) {
  const groups = optionGroups || buildOptionGroups([], variants);
  if (!groups.length) return null;
  if (!isSelectionComplete(groups, optionSelections)) return null;

  const targetKey = selectionKey(
    Object.fromEntries(groups.map((g) => [g.id, normalizeValue(optionSelections[g.id])]))
  );

  return (
    (variants || []).find((v) => {
      const map = getVariantSelectionMap(v);
      const key = selectionKey(
        Object.fromEntries(groups.map((g) => [g.id, normalizeValue(map[g.id])]))
      );
      return key === targetKey;
    }) || null
  );
}

/**
 * Whether a value remains possible given current partial selections.
 * When requireInStock, only count variants with stockQuantity > 0.
 */
export function isValueAvailable(
  variants = [],
  optionGroups = [],
  optionSelections = {},
  groupId,
  value,
  { requireInStock = true } = {}
) {
  const wanted = normalizeValue(value);
  if (!wanted) return false;

  const partial = { ...optionSelections, [groupId]: wanted };

  return (variants || []).some((v) => {
    if (requireInStock && !(Number(v.stockQuantity) > 0)) return false;
    if (v.isActive === false) return false;
    const map = getVariantSelectionMap(v);
    return Object.keys(partial).every((id) => {
      const sel = normalizeValue(partial[id]);
      if (!sel) return true;
      return normalizeValue(map[id]) === sel;
    });
  });
}

/**
 * After picking a value, clear later (or any) selections that become impossible.
 */
export function pruneInvalidSelections(variants, optionGroups, optionSelections, { requireInStock = true } = {}) {
  const next = { ...optionSelections };
  (optionGroups || []).forEach((g) => {
    const current = normalizeValue(next[g.id]);
    if (!current) return;
    if (!isValueAvailable(variants, optionGroups, next, g.id, current, { requireInStock })) {
      delete next[g.id];
    }
  });
  return next;
}

/** True when variants carry structured categoryAttribute links (not legacy SKU-only). */
export function hasStructuredVariantAttributes(variants = []) {
  return (variants || []).some((v) =>
    (v.attributes || []).some((a) => attrIdOf(a) && normalizeValue(a.value))
  );
}

/**
 * Merge existing variant rows with newly generated cartesian selections.
 * Match by selectionKey; preserve sku/price/stock/image when regenerating.
 */
export function mergeGeneratedVariants({
  existingVariants = [],
  selections = [],
  optionGroups = [],
  basePrice = '',
  baseDiscountPrice = '',
  skuPrefix = 'VAR',
}) {
  const existingByKey = new Map();
  (existingVariants || []).forEach((v) => {
    const map = typeof v.attributes === 'object' && !Array.isArray(v.attributes)
      ? v.attributes
      : getVariantSelectionMap(v);
    existingByKey.set(selectionKey(map), v);
  });

  return (selections || []).map((sel, index) => {
    const key = selectionKey(sel);
    const prev = existingByKey.get(key);
    const hintParts = (optionGroups || []).map((g) => sel[g.id]).filter(Boolean);
    const skuHint = `${skuPrefix}-${hintParts.join('-')}`.replace(/\s+/g, '').slice(0, 40);

    if (prev) {
      return {
        ...prev,
        attributes: { ...sel },
        sortOrder: index,
        isActive: prev.isActive !== false,
      };
    }

    return {
      sku: skuHint,
      price: basePrice || 0,
      discountPrice: baseDiscountPrice || '',
      stockQuantity: 0,
      isActive: true,
      sortOrder: index,
      imageUrl: '',
      attributes: { ...sel },
    };
  });
}
