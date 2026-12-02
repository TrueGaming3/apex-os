import {
  Beef, Footprints, Dumbbell, GlassWater, Moon, Brain, Coffee, BookOpen, Pill, Bike, Leaf, Apple, Sun, Heart, Music,
  PenLine, Smartphone, BedDouble, Droplets, Flame, Target, Check, Salad, CigaretteOff, WineOff, Gamepad2, Ban,
  Sparkles, Timer, Snowflake, Languages, Guitar, Sunrise, MoonStar, Sprout, Waves,
} from 'lucide-react';

// Icons a habit or routine can use (names are stored as strings in saved data).
export const ICONS = {
  Beef, Footprints, Dumbbell, GlassWater, Moon, Brain, Coffee, BookOpen, Pill, Bike, Leaf, Apple, Sun, Heart, Music,
  PenLine, Smartphone, BedDouble, Droplets, Flame, Target, Check, Salad, CigaretteOff, WineOff, Gamepad2, Ban,
  Sparkles, Timer, Snowflake, Languages, Guitar, Sunrise, MoonStar, Sprout, Waves,
};

export const HABIT_ICON_CHOICES = ['Check', 'Droplets', 'BookOpen', 'Brain', 'Dumbbell', 'Footprints', 'Moon', 'Sun', 'Pill', 'Salad', 'Apple', 'Heart', 'PenLine', 'Music', 'Languages', 'Guitar', 'Snowflake', 'Sprout', 'Bike', 'Waves', 'Smartphone', 'Target'];
export const QUIT_ICON_CHOICES = ['Ban', 'CigaretteOff', 'WineOff', 'Gamepad2', 'Smartphone', 'Coffee', 'Flame'];

export const iconFor = (name) => ICONS[name] || Check;
