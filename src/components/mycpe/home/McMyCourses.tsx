import React from 'react';
import { LibraryFilters, McLibrary } from './McLibrary';

/**
 * My Course: the learner's own courses, laid out like the Library (search, Filter, format tabs, course cards).
 * The Filter sheet adds Status (Not Started, In Progress, Assessment, Evaluation, Completed), and each card says
 * where the learner is with that course.
 */
export const McMyCourses: React.FC<{
  filters: LibraryFilters;
  onFilters: (f: LibraryFilters) => void;
  newAccount: boolean;
  bookmarks: string[];
  onBookmark: (id: string) => void;
  onBrowse: () => void;
  onOpen: (title: string) => void;
  header?: React.ReactNode;
}> = (p) => <McLibrary mode="mine" {...p} />;
