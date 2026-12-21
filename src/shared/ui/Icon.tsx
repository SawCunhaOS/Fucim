/** Line icons, 24×24, stroke only. */
const PATHS = {
  home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4Z',
  paw: 'M12 12c3 0 5.500 3 5.500 5.500 0 2-1.500 2.700-3 2.300a9 9 0 0 0-5 0c-1.500.4-3-.3-3-2.300C6.500 15 9 12 12 12ZM5 9.500a1.500 2 0 1 0 .01 0M9.300 4.500a1.500 2 0 1 0 .01 0M14.700 4.500a1.500 2 0 1 0 .01 0M19 9.500a1.500 2 0 1 0 .01 0',
  bowl: 'M3 12h18l-2.500 7h-13ZM7 12a5 4 0 0 1 10 0',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.500 4.500L19 7.500',
};
export type IconName = keyof typeof PATHS;
export const Icon = ({ name }: { name: IconName }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>;

/** The brand mark: a snout. */
export const Mark = () => <svg className="icon mark" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 4c3 0 5.600.7 5.600 2.900 0 2.500-3.300 5-5.600 5s-5.600-2.500-5.600-5C6.400 4.700 9 4 12 4Z"/><path d="M12 11.500v2.600M3 12.600c.5 3.600 2.300 5.400 4.700 5.400 2.500 0 4.300-1.500 4.300-3.900 0 2.400 1.800 3.900 4.300 3.900 2.400 0 4.200-1.800 4.700-5.400" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round"/><path d="M9.300 6.600c.6-.5 1.500-.7 2.500-.7" fill="none" stroke="var(--mk,var(--bg))" strokeWidth="1.300" strokeLinecap="round"/></svg>;
