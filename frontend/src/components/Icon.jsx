import React from 'react';
import {
  Briefcase, Laptop, TrendingUp, Award, RotateCcw, Home, ShoppingCart,
  Utensils, Car, Zap, Repeat, HeartPulse, ShoppingBag, Film, Plane,
  CreditCard, Tag, Shield, Target, Wallet, Sparkles, DollarSign, Landmark,
} from 'lucide-react';

const MAP = {
  briefcase: Briefcase,
  laptop: Laptop,
  'trending-up': TrendingUp,
  award: Award,
  'rotate-ccw': RotateCcw,
  home: Home,
  'shopping-cart': ShoppingCart,
  utensils: Utensils,
  car: Car,
  zap: Zap,
  repeat: Repeat,
  'heart-pulse': HeartPulse,
  'shopping-bag': ShoppingBag,
  film: Film,
  plane: Plane,
  'credit-card': CreditCard,
  tag: Tag,
  shield: Shield,
  target: Target,
  wallet: Wallet,
  sparkles: Sparkles,
  'dollar-sign': DollarSign,
  landmark: Landmark,
};

export const ICON_CHOICES = Object.keys(MAP);

export function CategoryIcon({ name, size = 16, style }) {
  const Comp = MAP[name] || Tag;
  return <Comp size={size} style={style} />;
}
