import type { ImageSourcePropType } from 'react-native';

/** Mobile networks a customer's number can be on, for e-load records. */
export const E_LOAD_NETWORKS: {
  id: string;
  label: string;
  logo: ImageSourcePropType;
}[] = [
  { id: 'smart', label: 'Smart', logo: require('@/assets/images/e-load/load-1.png') },
  { id: 'tnt', label: 'TNT', logo: require('@/assets/images/e-load/load-2.webp') },
  { id: 'globe', label: 'Globe', logo: require('@/assets/images/e-load/load-3.svg') },
  { id: 'tm', label: 'TM', logo: require('@/assets/images/e-load/load-4.png') },
  { id: 'dito', label: 'DITO', logo: require('@/assets/images/e-load/load-5.png') },
  { id: 'gomo', label: 'GOMO', logo: require('@/assets/images/e-load/load-6.png') },
];

export const isEloadNetwork = (id: string | null | undefined): boolean =>
  !!id && E_LOAD_NETWORKS.some((n) => n.id === id);
