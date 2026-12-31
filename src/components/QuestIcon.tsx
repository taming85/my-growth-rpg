import React from 'react';
import {
  BookOpen,
  Dumbbell,
  Target,
  Shield,
  TrendingUp,
  Users,
  Award,
  Flame,
  Zap,
  Droplet,
  Wallet,
  MessageSquare,
  Sparkles
} from 'lucide-react';

export const QuestIcon: React.FC<{ name: string; size?: number; color?: string }> = ({
  name,
  size = 20,
  color = 'currentColor'
}) => {
  const props = { size, color, strokeWidth: 2.1 };
  switch (name) {
    case 'book': return <BookOpen {...props} />;
    case 'dumbbell': return <Dumbbell {...props} />;
    case 'target': return <Target {...props} />;
    case 'shield': return <Shield {...props} />;
    case 'trending': return <TrendingUp {...props} />;
    case 'users': return <Users {...props} />;
    case 'award': return <Award {...props} />;
    case 'flame': return <Flame {...props} />;
    case 'zap': return <Zap {...props} />;
    case 'droplet': return <Droplet {...props} />;
    case 'wallet': return <Wallet {...props} />;
    case 'message': return <MessageSquare {...props} />;
    default: return <Sparkles {...props} />;
  }
};
