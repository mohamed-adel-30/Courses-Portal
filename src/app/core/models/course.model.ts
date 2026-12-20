export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type CourseSortOption = 'newest' | 'price-asc' | 'price-desc' | 'title-asc';

export type CategoryTheme = 'indigo' | 'emerald' | 'amber' | 'rose' | 'orange' | 'sky';

export interface Category {
  id: number;
  name: string;
  slug: string;
  icon: string;
  courseCount: number;
  theme: CategoryTheme;
}

export interface Tool {
  id: number;
  name: string;
  courseCount: number;
}

export interface Course {
  id: number;
  title: string;
  categoryId: number;
  categoryName: string;
  categoryTheme: CategoryTheme;
  level: CourseLevel;
  tools: string[];
  price: number;
  thumbnailUrl: string;
  rating: number;
  studentsCount: number;
  isBestseller: boolean;
  createdAt: string;
}

export interface CourseFilterParams {
  search?: string;
  categoryIds?: number[];
  levels?: CourseLevel[];
  tools?: string[];
  sortBy?: CourseSortOption;
  pageNumber?: number;
  pageSize?: number;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}
