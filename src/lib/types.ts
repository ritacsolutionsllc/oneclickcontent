export interface PostData {
  id?: string;
  day: number;
  platform: string;
  copy: string;
  hashtags: string[];
  image_idea: string;
  post_time: string;
  is_favorite?: boolean;
}

export interface DayData {
  day: number;
  posts: PostData[];
}

export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
