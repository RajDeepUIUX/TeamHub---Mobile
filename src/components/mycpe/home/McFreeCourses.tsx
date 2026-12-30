import React from 'react';
import { FREE_COURSES } from '../data/mycpeHomeData';
import { CourseInfo, courseInfoOf } from './courseInfo';
import { CourseCard } from './McLibrary';

/** Guest: the Free Courses tab, the same three courses as Home's Free Course for you */
export const McFreeCourses: React.FC<{
  header: React.ReactNode;
  bookmarks: string[];
  onBookmark: (id: string) => void;
  onOpenCourse: (c: CourseInfo) => void;
}> = ({ header, bookmarks, onBookmark, onOpenCourse }) => (
  <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F7FB]">
    {header}
    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar" style={{ paddingBottom: 'calc(var(--safe-bottom) + 100px)' }}>
      <div className="px-4 pt-4 pb-4 bg-white">
        <h1 className="text-[20px] leading-7 font-bold text-mc-ink tracking-[-0.01em]">
          Free <span className="text-mc-primary">Courses</span>
        </h1>
      </div>
      <ul className="px-4 pt-3 grid grid-cols-2 gap-3">
        {FREE_COURSES.map((c) => (
          <li key={c.id}>
            <CourseCard c={c} saved={bookmarks.includes(c.id)} onSave={() => onBookmark(c.id)} onOpen={() => onOpenCourse(courseInfoOf(c))} />
          </li>
        ))}
      </ul>
    </div>
  </div>
);
