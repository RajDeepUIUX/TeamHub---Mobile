import { McCourse } from '../data/mycpeHomeData';

/** What a course card hands to the details screen */
export interface CourseInfo {
  id: string;
  title: string;
  image: string;
  credits: number;
  rating: number;
  /** Learning method: "On Demand", "Live Webinars", "Podcasts"… */
  learning: string;
  /** Already on My Course: % watched (0 = registered, not started) */
  progress?: number;
  /** Qualifications it earns credit for */
  qualifications?: string[];
}

const LEARNING_OF: Record<McCourse['type'], string> = {
  'On-Demand': 'On Demand',
  Podcasts: 'Podcasts',
  'E-Books': 'E-Books',
  'Upcoming Webinar': 'Live Webinars',
};

/** From any card's course (Home, Library, My Course) */
export const courseInfoOf = (c: McCourse & { creditsNum?: number; ratingNum?: number; learning?: string; qualifications?: string[] }): CourseInfo => ({
  id: c.id,
  title: c.title.replace(/\.{3}$|…$/, ''),
  image: c.image,
  credits: c.creditsNum ?? (parseFloat(c.credits ?? '') || 1),
  rating: c.ratingNum ?? (parseFloat(c.rating ?? '') || 4.8),
  learning: c.learning ?? LEARNING_OF[c.type] ?? 'On Demand',
  progress: c.progress,
  qualifications: c.qualifications,
});

