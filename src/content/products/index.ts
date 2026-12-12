/**
 * The three product pages, always in this order: Sheers, Blackout curtains, Blackout blinds.
 */
import { sheers } from './sheers';
import { blackoutCurtains } from './blackout-curtains';
import { blackoutBlinds } from './blackout-blinds';
import type { ProductContent, ProductKey } from './types';

export const productPages: ProductContent[] = [sheers, blackoutCurtains, blackoutBlinds];

export const productByKey: Record<ProductKey, ProductContent> = { sheers, blackoutCurtains, blackoutBlinds };

export type { ProductContent, ProductKey, Theme, Band } from './types';
