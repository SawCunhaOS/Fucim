/** Line icons, 24×24, stroke only. */
const PATHS = {
  phone: 'M6.5 4h3l1.500 4.500-2 1.500a12 12 0 0 0 5 5l1.500-2 4.500 1.500v3a2 2 0 0 1-2.200 2A16.500 16.500 0 0 1 4.500 6.200 2 2 0 0 1 6.500 4Z',
  home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4Z',
  paw: 'M12 12c3 0 5.500 3 5.500 5.500 0 2-1.500 2.700-3 2.300a9 9 0 0 0-5 0c-1.500.4-3-.3-3-2.300C6.500 15 9 12 12 12ZM5 9.500a1.500 2 0 1 0 .01 0M9.300 4.500a1.500 2 0 1 0 .01 0M14.700 4.500a1.500 2 0 1 0 .01 0M19 9.500a1.500 2 0 1 0 .01 0',
  heart: 'M12 20S4 15 4 9.500A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.500C20 15 12 20 12 20Z',
  bowl: 'M3 12h18l-2.500 7h-13ZM7 12a5 4 0 0 1 10 0',
  clock: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
  litter: 'M3 10h18l-2 9H5ZM7 10V6h6v4M9 14h.01M12 16h.01M15 14h.01',
  vac: 'm17 3 4 4M19 5l-3 3M13 5l6 6M14.500 6.500 6 15v3h3l8.500-8.500M6 18l-3 3M10 11l2 2',
  vet: 'M6 4v5a4 4 0 0 0 8 0V4M10 13v2.500a4.500 4.500 0 0 0 9 0V13M19 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  scale: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM8 10a5 5 0 0 1 8 0ZM12 10l1-2',
  pill: 'M10 20a4.500 4.500 0 0 1-6-6L14 4a4.500 4.500 0 0 1 6 6ZM9 9l6 6',
  wallet: 'M17 7V4H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h15V7H5M16 13h.01',
  bag: 'M5 8h14l1 12H4ZM8.500 8a3.500 3.500 0 0 1 7 0',
  walk: 'M7 5a3.500 3.500 0 0 1 7 0c0 6-7 5-7 10a3 3 0 0 0 3 3h7M17 15l3 3-3 3',
  drop: 'M12 3s6 6.500 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11Z',
  spark: 'M12 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z',
  note: 'M6 3h9l4 4v14H6ZM9 11h7M9 15h5',
  cam: 'M4 8h4l1.500-2.500h5L16 8h4v11H4ZM12 16.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  cal: 'M5 6h14v14H5ZM5 10h14M9 3v4M15 3v4',
  book: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2ZM5 18a2 2 0 0 1 2-2h12M9 8h6',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l4 4',
  down: 'm6 9 6 6 6-6',
  next: 'm9 6 6 6-6 6',
  check: 'm5 12 5 5 9-10',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  edit: 'M4 20h4L19 9l-4-4L4 16Z',
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M18 6 6 18',
  code: 'm8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
  back: 'm15 6-6 6 6 6', sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z', down2: 'M12 4v11m-5-5 5 5 5-5M5 20h14', print: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7Z',
};
export type IconName = keyof typeof PATHS;
export const Icon = ({ name }: { name: IconName }) => <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>;

/** The brand mark: a snout. */
export const Mark = () => <svg className="ic mk" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 4c3 0 5.600.7 5.600 2.900 0 2.500-3.300 5-5.600 5s-5.600-2.500-5.600-5C6.400 4.700 9 4 12 4Z"/><path d="M12 11.500v2.600M3 12.600c.5 3.600 2.300 5.400 4.700 5.400 2.500 0 4.300-1.500 4.300-3.900 0 2.400 1.800 3.900 4.300 3.900 2.400 0 4.200-1.800 4.700-5.400" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round"/><path d="M9.300 6.600c.6-.5 1.500-.7 2.500-.7" fill="none" stroke="var(--mk,var(--bg))" strokeWidth="1.300" strokeLinecap="round"/></svg>;
