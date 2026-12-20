export const CITIES = ['Bengaluru', 'Pune', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai'];

export const AMENITY_OPTIONS = [
  'Wi-Fi 200 Mbps',
  'Attached Bath',
  'Balcony',
  'AC',
  'Cook & Maid',
  'Washing Machine',
  'Power Backup',
  'Study Desk',
  'Gated Society',
  'Gym Access',
  'Fridge',
  'RO Water',
  'Parking',
  'CCTV Security',
  'Lift',
];

export const PHOTO_PRESETS = [
  { url: '/images/flat-bengaluru.jpg', label: 'Sunlit Living Room' },
  { url: '/images/room-indiranagar.jpg', label: 'Private Bedroom' },
  { url: '/images/flat-pune.jpg', label: 'Kitchen & Dining' },
  { url: '/images/room-mumbai.jpg', label: 'Balcony Bedroom' },
  { url: '/images/room-delhi.jpg', label: 'Student Study Room' },
  { url: '/images/flat-hyderabad.jpg', label: 'Terrace Lounge' },
];

export function formatINR(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateStr) {
  if (!dateStr) return 'Immediate';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatTimeAgo(dateStr) {
  if (!dateStr) return '';
  const iso = dateStr.includes('T') ? dateStr : `${dateStr.replace(' ', 'T')}Z`;
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(iso);
}

export function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function humanizeLabel(value = '') {
  const map = {
    'have-room': 'Spare Room',
    'need-flatmate': 'Seeking Flatmate',
    'private': 'Private Room',
    'shared': 'Shared Room',
    'studio': 'Studio',
    'entire-flat': 'Entire Flat',
    'worker': 'Working Pro',
    'student': 'Student',
    'any': 'Anyone welcome',
    'veg': 'Vegetarian',
    'non-veg': 'Non-veg ok',
    'eggetarian': 'Eggetarian',
    'no-smoking': 'No Smoking',
    'outside-only': 'Balcony Smoking',
    'allowed': 'Smoking OK',
    'non-smoker': 'Non-smoker',
    'occasional': 'Occasional smoker',
    'smoker': 'Smoker',
    'pet-friendly': 'Pet-friendly',
    'no-pets': 'No Pets',
    'early-bird': 'Early Bird',
    'night-owl': 'Night Owl',
    'flexible': 'Flexible Rhythm',
    'very-tidy': 'Very Tidy',
    'balanced': 'Balanced Tidy',
    'relaxed': 'Relaxed',
    'fully-furnished': 'Fully Furnished',
    'semi-furnished': 'Semi-Furnished',
    'unfurnished': 'Unfurnished',
  };
  return map[value] || value.replace(/-/g, ' ');
}
