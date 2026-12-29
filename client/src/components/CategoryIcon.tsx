import {
  BookOpen, FileText, Shield, Users, Cookie, Scale, Award, ShoppingCart,
  Lock, RotateCcw, RefreshCw, CreditCard, Copyright, Gavel, CheckCircle,
} from 'lucide-react';

const ICON_MAP: Record<string, any> = {
  BookOpen,
  FileText,
  Shield,
  Users,
  Cookie,
  Scale,
  Award,
  ShoppingCart,
  Lock,
  RotateCcw,
  RefreshCw,
  CreditCard,
  Copyright,
  Gavel,
  CheckCircle,
};

export function CategoryIcon({ name, className = 'h-5 w-5' }: { name?: string; className?: string }) {
  const Icon = (name && ICON_MAP[name]) || FileText;
  return <Icon className={className} />;
}
