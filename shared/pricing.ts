import type { Proposal } from './types.js';

export interface PricingBreakdown {
  tierPrice: number;
  addonsTotal: number;
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  grandTotal: number;
}

/**
 * Deterministic pricing calculator used across MCP tools, backend API, and UI.
 * Zero AI involved — pure arithmetic.
 */
export function calculateProposalTotal(
  proposal: Pick<Proposal, 'tiers' | 'selectedTierId' | 'addons' | 'discountPercent' | 'taxPercent'>,
  overrideTierId?: string,
  overrideAddonIds?: string[]
): PricingBreakdown {
  const activeTierId = overrideTierId ?? proposal.selectedTierId ?? proposal.tiers[0]?.id;
  const activeTier = proposal.tiers.find((t) => t.id === activeTierId) ?? proposal.tiers[0];
  const tierPrice = activeTier ? Number(activeTier.price) || 0 : 0;

  const addonsTotal = proposal.addons.reduce((sum, addon) => {
    const isSelected = overrideAddonIds ? overrideAddonIds.includes(addon.id) : addon.selected;
    return isSelected ? sum + (Number(addon.price) || 0) : sum;
  }, 0);

  const subtotal = tierPrice + addonsTotal;
  const discountRate = Math.max(0, Math.min(100, Number(proposal.discountPercent) || 0)) / 100;
  const discountAmount = Math.round(subtotal * discountRate * 100) / 100;
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxRate = Math.max(0, Math.min(100, Number(proposal.taxPercent) || 0)) / 100;
  const taxAmount = Math.round(taxableAmount * taxRate * 100) / 100;
  const grandTotal = Math.round((taxableAmount + taxAmount) * 100) / 100;

  return {
    tierPrice,
    addonsTotal,
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    grandTotal
  };
}

export function formatMoney(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString('en-US')}`;
  }
}

