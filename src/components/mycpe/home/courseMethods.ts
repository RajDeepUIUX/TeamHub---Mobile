import type React from 'react';
import { FileText, Headphones, MapPin, PlayCircle, Radio, Users, Zap } from 'lucide-react';

/** The learning method on a course card's picture and the details screen, as one item ("Live Webinar") */
export const METHOD: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  'Live Webinars': { label: 'Live Webinar', icon: Radio },
  Conferences: { label: 'Conference', icon: Users },
  'In-Person Events': { label: 'In-Person Event', icon: MapPin },
  'On Demand': { label: 'On Demand', icon: PlayCircle },
  'Nano Courses': { label: 'Nano Course', icon: Zap },
  'E-Books': { label: 'E-Book', icon: FileText },
  Podcasts: { label: 'Podcast', icon: Headphones },
};
