// Three takes on the same map
export const THEMES = {
  day: {
    label: 'Day', sky: ['#2f9df0', '#7fd0fb', '#d8f7f4'], fog: '#c9f2ee', near: 90, far: 300,
    sun: ['#fff6dc', 2.3, [-0.5, 1, 0.42]], hemi: ['#e9fbff', '#9fdc9a', 1.75],
    ground: ['#8fe07f', '#a8ea8c', '#79d183'], park: '#5cc777', road: '#6fa5a9', edge: '#f8f4b4', plaza: '#f3cf9f',
    water: ['#3fb4ee', '#5cc8f5', '#e6fbff'], sand: '#f4e6b4',
    walls: ['#dff3e6', '#e9f1da', '#f3ecd6', '#d6ecee', '#f5e2cf'], wallBase: '#a9dcb4', window: '#a5cfcb',
    stone: ['#f0cfa0', '#e3b783', '#f7dfb9'], glow: 0, lamps: 0, stars: 0, cloud: ['#ffffff', 0.95], floor: '#000000', orb: null,
  },
  sunrise: {
    label: 'Sunrise', sky: ['#6d7fd6', '#f7a6a0', '#ffe3a6'], fog: '#ffd9b0', near: 80, far: 290,
    sun: ['#ffc37d', 2.7, [0.95, 0.62, -0.12]], hemi: ['#ffd9d2', '#a8b98a', 1.35],
    ground: ['#a9cf72', '#c3da7e', '#8fc07a'], park: '#72b06a', road: '#94849f', edge: '#ffeeb0', plaza: '#ffc48d',
    water: ['#e58f8b', '#f6ad92', '#fff0c4'], sand: '#fbd9a0',
    walls: ['#fff0dc', '#ffe3cd', '#fff4dc', '#fbe0dc', '#ffe6c6'], wallBase: '#cfc48b', window: '#d99a86',
    stone: ['#f5bd86', '#e2a06c', '#ffd7a3'], glow: 0.05, lamps: 0.1, stars: 0, cloud: ['#ffd9cf', 0.85], floor: '#ff9d5c', orb: ['#fff3c9', '#ffb35c', 19],
  },
  aarti: {
    label: 'Evening aarti', sky: ['#0d1546', '#2b3b8f', '#a25c9b'], fog: '#6b5099', near: 70, far: 280,
    sun: ['#d3dcff', 1.5, [0.5, 1, 0.35]], hemi: ['#b4c6ff', '#4a93a5', 1.7],
    ground: ['#1f7577', '#26857c', '#1a686f'], park: '#175f5f', road: '#3d5c99', edge: '#7ee3d6', plaza: '#d68a5e',
    water: ['#1c3f96', '#2a55ae', '#8fb4ff'], sand: '#5f6fa0',
    walls: ['#5f93b8', '#6d8fbd', '#8089b8', '#5a9fb4', '#8c83b4'], wallBase: '#2f8391', window: '#ffcf6b',
    stone: ['#a77f94', '#8d6b8c', '#c4949a'], glow: 0.56, lamps: 1, stars: 1, cloud: ['#7a6cc0', 0.5], floor: '#ff9a3c', orb: ['#fffbe6', '#bfc8ff', 15],
  },
};
